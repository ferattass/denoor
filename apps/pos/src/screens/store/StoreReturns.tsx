import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PaymentMethod, formatTRY, formatTelefon } from "@denoor/shared";
import { useToast } from "../../app/providers";
import { CariSecici } from "../../components/CariSecici";
import { ApiError, api } from "../../lib/api";
import type {
  PaymentResult,
  StoreCustomerHistory,
  StoreCustomerRow,
  StoreSaleRow,
} from "../../lib/types";

/** Degisimde musteriye verilen yeni urun */
interface YeniUrun {
  variantId: string;
  name: string;
  size: string;
  color: string;
  price: number;
  stock: number;
  quantity: number;
}

/** Odemesi yarim kalan degisim: iade yazildi, yeni satisin fisi kesilemedi */
interface YarimDegisim {
  saleId: string;
  parts: Array<{ method: PaymentMethod; amount: number }>;
  fark: number;
}

/**
 * Satirin hala iade edilebilecek adedi.
 *
 * Sunucu daha once iade edileni varyant bazinda tutar. Ayni varyant satista
 * iki satirda da gecebilir; iade edilen adet satirlara sirayla dusulur.
 * Bu olmadan iade edilmis urun listede duruyor, kasiyer ikinci kez
 * isaretleyip sunucudan hata aliyordu.
 */
function kalanAdetler(sale: StoreSaleRow): Record<string, number> {
  const iadeEdilen = new Map<string, number>();
  for (const iade of sale.returns ?? []) {
    for (const line of iade.lines) {
      iadeEdilen.set(
        line.variantId,
        (iadeEdilen.get(line.variantId) ?? 0) + line.quantity,
      );
    }
  }
  const kalan: Record<string, number> = {};
  for (const line of sale.lines) {
    const dusulecek = line.variantId
      ? Math.min(line.quantity, iadeEdilen.get(line.variantId) ?? 0)
      : 0;
    if (line.variantId)
      iadeEdilen.set(
        line.variantId,
        (iadeEdilen.get(line.variantId) ?? 0) - dusulecek,
      );
    kalan[line.id] = line.quantity - dusulecek;
  }
  return kalan;
}

/** Satista hala geri gelebilecek urun var mi */
function iadeyeAcik(sale: StoreSaleRow): boolean {
  return Object.values(kalanAdetler(sale)).some((adet) => adet > 0);
}

const tarih = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

const tarihSaat = (value?: string | null) =>
  value ? new Date(value).toLocaleString("tr-TR") : "—";

/**
 * Iade / degisim.
 *
 * Akis musteriden baslar: kasiyer telefonu ya da adi yazar, musteriyi bulur,
 * ALDIGI URUNLER tek listede gorunur ve geri gelen malin satirindan iade
 * baslatilir. Liste tarihle kisitli degildir; uc yil onceki alisveris de
 * gelir, cunku fis kaybolur numara kalir.
 *
 * Musterisi kaydedilmemis eski satislar icin "Fiş / ürün ara" sekmesi var:
 * fis no, urun adi ya da barkodla bulunur, istenirse o satisa telefon
 * yazilarak musterinin sayfasina tasinir.
 *
 * Iade her zaman BIR SATISTAN yapilir: iade tutari bugunku etiket
 * fiyatindan degil, musterinin O GUN ODEDIGI tutardan hesaplanir; indirimli
 * satilmis mal tam fiyattan geri odenmez.
 *
 * Defolu mal "tekrar satilamaz" isaretlenirse stoga geri girmez; boylece
 * raftaki adet ile sistemdeki adet ayrisamaz.
 *
 * Degisim tek adimdir: geri gelen mal secilir, yeni mal ayni ekranda
 * okutulur, yalnizca ARADAKI FARK alinir ya da geri verilir. Arka planda
 * iade (EXCHANGE) + yeni satis yazilir; iade tutari iki tarafta da nakit
 * gecer ve kasada sifirlanir, boylece kasaya net etki yalnizca farktir.
 */
export function StoreReturns() {
  const client = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const [sekme, setSekme] = useState<"musteri" | "fis">("musteri");
  const [musteriArama, setMusteriArama] = useState("");
  const [fisArama, setFisArama] = useState("");
  // Musteri defterinden "Iade al" ile gelinirse kisi secili acilir
  const [customerId, setCustomerId] = useState(params.get("musteri") ?? "");
  const [saleId, setSaleId] = useState(params.get("satis") ?? "");
  const [musteriEkle, setMusteriEkle] = useState(false);

  const [type, setType] = useState<"RETURN" | "EXCHANGE">("RETURN");
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [reason, setReason] = useState("");
  /** satirId -> iade edilen adet */
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  /** satirId -> tekrar satilabilir mi */
  const [restock, setRestock] = useState<Record<string, boolean>>({});
  const [yeniBarkod, setYeniBarkod] = useState("");
  const [yeniUrunler, setYeniUrunler] = useState<YeniUrun[]>([]);
  const [yarim, setYarim] = useState<YarimDegisim | null>(null);

  const aranan = fisArama.trim();

  const customers = useQuery({
    queryKey: ["store-customers", musteriArama.trim()],
    queryFn: () =>
      api.get<StoreCustomerRow[]>(
        `/store/customers${musteriArama.trim() ? `?search=${encodeURIComponent(musteriArama.trim())}` : ""}`,
      ),
    enabled: sekme === "musteri",
  });

  const history = useQuery({
    queryKey: ["store-customer", customerId],
    queryFn: () =>
      api.get<StoreCustomerHistory>(`/store/customers/${customerId}`),
    enabled: Boolean(customerId),
  });

  const fisSonuc = useQuery({
    queryKey: ["store-sale-search", aranan],
    queryFn: () =>
      api.get<StoreSaleRow[]>(
        `/store/sales/search?q=${encodeURIComponent(aranan)}`,
      ),
    enabled: sekme === "fis" && aranan.length >= 2,
  });

  const sonSatislar = useQuery({
    queryKey: ["store-sales"],
    queryFn: () => api.get<StoreSaleRow[]>("/store/sales?limit=50"),
    enabled: sekme === "fis" && aranan.length < 2,
  });

  /** Musteriler sayfasindan "Iade al" ile gelinen satis listede olmayabilir */
  const baglantiSatis = useQuery({
    queryKey: ["store-sale", saleId],
    queryFn: () => api.get<StoreSaleRow>(`/store/sales/${saleId}`),
    enabled: Boolean(saleId),
  });

  const musteriSatislari = history.data?.sales ?? [];

  const fisListesi = useMemo(
    () =>
      aranan.length >= 2
        ? (fisSonuc.data ?? [])
        : (sonSatislar.data ?? []).filter((sale) => sale.status === "PAID"),
    [aranan, fisSonuc.data, sonSatislar.data],
  );

  const secili = saleId
    ? (musteriSatislari.find((sale) => sale.id === saleId) ??
      fisListesi.find((sale) => sale.id === saleId) ??
      baglantiSatis.data ??
      null)
    : null;
  const kalanlar = useMemo(
    () => (secili ? kalanAdetler(secili) : {}),
    [secili],
  );

  /** Musterinin butun aldiklari tek listede: "ne almisti?" sorusunun cevabi */
  const alinanlar = useMemo(
    () =>
      musteriSatislari.flatMap((sale) => {
        const kalan = kalanAdetler(sale);
        return sale.lines.map((line) => ({
          key: line.id,
          sale,
          line,
          kalan: kalan[line.id] ?? line.quantity,
        }));
      }),
    [musteriSatislari],
  );

  // Baglantiyla gelen satisin musterisi soldaki listede de secili gelsin
  useEffect(() => {
    const account = baglantiSatis.data?.account;
    if (account && !customerId) setCustomerId(account.id);
  }, [baglantiSatis.data, customerId]);

  // Adres temizlenir: sayfa yenilenince kasiyer ayni satisa geri dusmesin
  useEffect(() => {
    if (params.get("satis") || params.get("musteri"))
      setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Musterinin bir adet icin gercekten odedigi tutar */
  const birimTutar = (line: StoreSaleRow["lines"][number]) =>
    line.quantity > 0 ? Math.round(line.gross / line.quantity) : 0;

  const iadeToplam = (secili?.lines ?? []).reduce(
    (toplam, line) => toplam + birimTutar(line) * (quantities[line.id] ?? 0),
    0,
  );
  const secilenAdet = Object.values(quantities).reduce(
    (toplam, adet) => toplam + adet,
    0,
  );
  const yeniToplam = yeniUrunler.reduce(
    (toplam, urun) => toplam + urun.price * urun.quantity,
    0,
  );
  /** Artiysa musteri oder, eksiyse musteriye geri verilir */
  const fark = yeniToplam - iadeToplam;
  const degisim = type === "EXCHANGE";

  // Yeni urun ucuz cikinca kart secenegi kalkar; secili kalmasin
  useEffect(() => {
    if (degisim && fark < 0 && method === PaymentMethod.CARD)
      setMethod(PaymentMethod.CASH);
  }, [degisim, fark, method]);

  function formuSifirla() {
    setQuantities({});
    setRestock({});
    setYeniUrunler([]);
    setYeniBarkod("");
  }

  function yeniAdet(variantId: string, yon: 1 | -1) {
    setYeniUrunler((onceki) =>
      onceki
        .map((urun) =>
          urun.variantId === variantId
            ? { ...urun, quantity: Math.min(urun.stock, urun.quantity + yon) }
            : urun,
        )
        .filter((urun) => urun.quantity > 0),
    );
  }

  const yeniOkut = useMutation({
    mutationFn: (code: string) =>
      api.get<Omit<YeniUrun, "quantity">>(
        `/store/barcode/${encodeURIComponent(code)}`,
      ),
    onSuccess: (variant) => {
      setYeniBarkod("");
      const sepetteki =
        yeniUrunler.find((urun) => urun.variantId === variant.variantId)
          ?.quantity ?? 0;
      if (variant.stock <= sepetteki) {
        toast.show(`${variant.name} ${variant.size} stokta yok`, "warn");
        return;
      }
      setYeniUrunler((onceki) =>
        sepetteki > 0
          ? onceki.map((urun) =>
              urun.variantId === variant.variantId
                ? { ...urun, quantity: urun.quantity + 1 }
                : urun,
            )
          : [...onceki, { ...variant, quantity: 1 }],
      );
    },
    onError: (error) => {
      setYeniBarkod("");
      toast.show(
        error instanceof ApiError ? error.message : "Ürün bulunamadı",
        "error",
      );
    },
  });

  function satisSec(id: string) {
    setSaleId(id);
    formuSifirla();
    // "Cariden dus" yalnizca cariye satilmis satista gecerli
    setMethod((onceki) =>
      onceki === PaymentMethod.ACCOUNT ? PaymentMethod.CASH : onceki,
    );
  }

  function musteriSec(id: string) {
    setCustomerId(id);
    setSaleId("");
    formuSifirla();
  }

  function adetDegistir(lineId: string, enFazla: number, yon: 1 | -1) {
    setQuantities((onceki) => {
      const simdiki = onceki[lineId] ?? 0;
      const yeni = Math.min(enFazla, Math.max(0, simdiki + yon));
      return { ...onceki, [lineId]: yeni };
    });
  }

  /** Musterisi kaydedilmemis satisa telefon yazmak */
  const musteriBagla = useMutation({
    mutationFn: (accountId: string) =>
      api.patch<{ id: string }>(`/store/sales/${saleId}/customer`, {
        accountId,
      }),
    onSuccess: () => {
      toast.show("Satış müşteriye bağlandı", "success");
      void client.invalidateQueries({ queryKey: ["store-customers"] });
      void client.invalidateQueries({ queryKey: ["store-customer"] });
      void client.invalidateQueries({ queryKey: ["store-sale-search"] });
      void client.invalidateQueries({ queryKey: ["store-sales"] });
      void client.invalidateQueries({ queryKey: ["store-sale", saleId] });
    },
    onError: (error) =>
      toast.show(
        error instanceof ApiError ? error.message : "Müşteri bağlanamadı",
        "error",
      ),
  });

  function yenile() {
    void client.invalidateQueries({ queryKey: ["store-stock"] });
    void client.invalidateQueries({ queryKey: ["store-sales"] });
    void client.invalidateQueries({ queryKey: ["store-sale-search"] });
    void client.invalidateQueries({ queryKey: ["store-sale", saleId] });
    void client.invalidateQueries({ queryKey: ["store-customers"] });
    void client.invalidateQueries({ queryKey: ["store-customer"] });
  }

  function degisimBitti(payment: PaymentResult, farkTutar: number) {
    const farkMetni =
      farkTutar > 0
        ? `${formatTRY(farkTutar)} alındı`
        : farkTutar < 0
          ? `${formatTRY(-farkTutar)} geri verildi`
          : "fark yok";
    toast.show(
      payment.state === "COMPLETED"
        ? `Değişim tamam · ${farkMetni} · fiş no ${payment.receiptNo}`
        : `Değişim kaydedildi · ${farkMetni}${payment.warning ? ` · ${payment.warning}` : ""}`,
      payment.state === "COMPLETED" ? "success" : "warn",
    );
    setYarim(null);
    yenile();
    setSaleId("");
    formuSifirla();
    setReason("");
  }

  /**
   * Siralama bilerek boyle: once yeni satis acilir (stok yetmezse burada
   * durur, hicbir sey yazilmamis olur), sonra iade, en son odeme/fis.
   * Odeme duserse iade yazilmis olur; ekran "odemeyi tamamla" ile ayni
   * satisi bitirir, iade ikinci kez yazilmaz.
   */
  const degistir = useMutation({
    mutationFn: async () => {
      const yeni = await api.post<{ id: string; total: number }>(
        "/store/sales",
        {
          lines: yeniUrunler.map((urun) => ({
            variantId: urun.variantId,
            quantity: urun.quantity,
          })),
          ...(secili?.account ? { accountId: secili.account.id } : {}),
        },
      );
      const cariyeIade = fark < 0 && method === PaymentMethod.ACCOUNT;
      const iade = await api.post<{ id: string; total: number }>(
        "/store/returns",
        {
          originalSaleId: saleId,
          type: "EXCHANGE",
          method: cariyeIade ? PaymentMethod.ACCOUNT : PaymentMethod.CASH,
          reason,
          lines: (secili?.lines ?? [])
            .filter((line) => (quantities[line.id] ?? 0) > 0 && line.variantId)
            .map((line) => ({
              variantId: line.variantId!,
              quantity: quantities[line.id]!,
              restock: restock[line.id] ?? true,
            })),
        },
      );
      // Iade tutari nakit girip nakit cikar (kasada sifirlanir); fark
      // secilen yontemle alinir. Yeni urun ucuzsa fark iadeyle geri doner.
      const farkTutar = yeni.total - iade.total;
      const parcalar =
        farkTutar >= 0
          ? [
              { method: PaymentMethod.CASH, amount: iade.total },
              { method, amount: farkTutar },
            ]
          : [
              {
                method: cariyeIade ? PaymentMethod.ACCOUNT : PaymentMethod.CASH,
                amount: yeni.total,
              },
            ];
      // Ayni yontem iki kez gecmesin; sifir tutarli parca gonderilmez
      const parts: YarimDegisim["parts"] = [];
      for (const parca of parcalar) {
        const ayni = parts.find((part) => part.method === parca.method);
        if (ayni) ayni.amount += parca.amount;
        else if (parca.amount > 0) parts.push({ ...parca });
      }
      const bekleyen = { saleId: yeni.id, parts, fark: farkTutar };
      setYarim(bekleyen);
      const payment = await api.post<PaymentResult>(
        `/store/sales/${yeni.id}/pay`,
        { parts },
      );
      return { payment, farkTutar };
    },
    onSuccess: ({ payment, farkTutar }) => degisimBitti(payment, farkTutar),
    onError: (error) => {
      yenile();
      toast.show(
        error instanceof ApiError ? error.message : "Değişim tamamlanamadı",
        "error",
      );
    },
  });

  const odemeyiTamamla = useMutation({
    mutationFn: (bekleyen: YarimDegisim) =>
      api.post<PaymentResult>(`/store/sales/${bekleyen.saleId}/pay`, {
        parts: bekleyen.parts,
      }),
    onSuccess: (payment, bekleyen) => degisimBitti(payment, bekleyen.fark),
    onError: (error) =>
      toast.show(
        error instanceof ApiError ? error.message : "Ödeme alınamadı",
        "error",
      ),
  });

  const submit = useMutation({
    mutationFn: () => {
      const lines = (secili?.lines ?? [])
        .filter((line) => (quantities[line.id] ?? 0) > 0 && line.variantId)
        .map((line) => ({
          variantId: line.variantId!,
          quantity: quantities[line.id]!,
          restock: restock[line.id] ?? true,
        }));
      return api.post<{ id: string; total: number }>("/store/returns", {
        originalSaleId: saleId,
        type,
        method,
        reason,
        lines,
      });
    },
    onSuccess: (result) => {
      toast.show(`İade kaydedildi · ${formatTRY(result.total)}`, "success");
      yenile();
      setSaleId("");
      formuSifirla();
      setReason("");
    },
    onError: (error) =>
      toast.show(
        error instanceof ApiError ? error.message : "İade kaydedilemedi",
        "error",
      ),
  });

  const seciliMusteri = history.data?.customer ?? null;

  return (
    <div className="content">
      <div className="page-head">
        <h1>İade / Değişim</h1>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(260px, 340px) minmax(0, 1fr)",
          gap: 16,
          alignItems: "start",
        }}
      >
        {/* ---------------------------------------------------- sol: kim? */}
        <div className="card" style={{ padding: 14 }}>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`chip chip--navy${sekme === "musteri" ? " chip--active" : ""}`}
              onClick={() => {
                setSekme("musteri");
                setSaleId("");
                formuSifirla();
              }}
            >
              Müşteriler
            </button>
            <button
              type="button"
              className={`chip chip--navy${sekme === "fis" ? " chip--active" : ""}`}
              onClick={() => {
                setSekme("fis");
                setCustomerId("");
                setSaleId("");
                formuSifirla();
              }}
            >
              Fiş / ürün ara
            </button>
          </div>

          {sekme === "musteri" ? (
            <>
              <input
                className="input"
                type="search"
                inputMode="tel"
                placeholder="Telefon ya da ad ara..."
                value={musteriArama}
                onChange={(event) => setMusteriArama(event.target.value)}
                style={{ marginBottom: 10 }}
              />
              {customers.isLoading && <p className="hint">Yükleniyor…</p>}
              {customers.data?.length === 0 && !customers.isLoading && (
                <div className="empty">
                  {musteriArama.trim()
                    ? 'Bu numara/ada kayıtlı müşteri yok. Fişi varsa "Fiş / ürün ara" ile bulun.'
                    : "Henüz müşteri kaydı olan satış yok."}
                </div>
              )}
              <div
                style={{
                  display: "grid",
                  gap: 8,
                  maxHeight: 560,
                  overflowY: "auto",
                }}
              >
                {(customers.data ?? []).map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    className={`btn${customer.id === customerId ? " btn--primary" : ""}`}
                    style={{
                      display: "grid",
                      gap: 2,
                      justifyItems: "start",
                      textAlign: "left",
                      minHeight: 62,
                      padding: "10px 12px",
                    }}
                    onClick={() => musteriSec(customer.id)}
                  >
                    <strong>{customer.name}</strong>
                    <span style={{ fontSize: 12, opacity: 0.8 }}>
                      {customer.phone
                        ? formatTelefon(customer.phone)
                        : "Telefon yok"}{" "}
                      · {customer.saleCount} alışveriş · son{" "}
                      {tarih(customer.lastSaleAt)}
                    </span>
                    {customer.returnCount > 0 && (
                      <span style={{ fontSize: 12, opacity: 0.8 }}>
                        {customer.returnCount} iade ·{" "}
                        {formatTRY(customer.returnTotal)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <input
                className="input"
                type="search"
                placeholder="Fiş no, ürün adı ya da barkod..."
                value={fisArama}
                onChange={(event) => setFisArama(event.target.value)}
                style={{ marginBottom: 10 }}
              />
              {(fisSonuc.isLoading || sonSatislar.isLoading) && (
                <p className="hint">Yükleniyor…</p>
              )}
              {fisListesi.length === 0 &&
                !fisSonuc.isLoading &&
                !sonSatislar.isLoading && (
                  <div className="empty">
                    {aranan.length >= 2
                      ? "Satış bulunamadı."
                      : "İade edilebilecek satış yok."}
                  </div>
                )}
              <div
                style={{
                  display: "grid",
                  gap: 8,
                  maxHeight: 560,
                  overflowY: "auto",
                }}
              >
                {fisListesi.map((sale) => {
                  const acik = iadeyeAcik(sale);
                  return (
                    <button
                      key={sale.id}
                      type="button"
                      className={`btn${sale.id === saleId ? " btn--primary" : ""}`}
                      style={{
                        display: "grid",
                        gap: 2,
                        justifyItems: "start",
                        textAlign: "left",
                        padding: "10px 12px",
                        opacity: acik ? 1 : 0.55,
                      }}
                      onClick={() => satisSec(sale.id)}
                    >
                      <strong>
                        {sale.code} · {formatTRY(sale.total)}
                      </strong>
                      <span style={{ fontSize: 12, opacity: 0.8 }}>
                        {tarihSaat(sale.closedAt ?? sale.createdAt)}
                        {sale.account
                          ? ` · ${sale.account.name}`
                          : " · müşteri yok"}
                      </span>
                      <span style={{ fontSize: 12, opacity: 0.8 }}>
                        {sale.lines
                          .map((line) => line.name)
                          .slice(0, 3)
                          .join(", ")}
                        {sale.lines.length > 3 ? "…" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* ------------------------------------ sag: aldiklari ve iade formu */}
        <div style={{ display: "grid", gap: 16 }}>
          {yarim && !degistir.isPending && (
            <div
              className="card"
              style={{
                padding: 14,
                border: "2px solid var(--danger, #c0392b)",
              }}
            >
              <strong>Değişim yarım kaldı</strong>
              <p className="hint" style={{ margin: "6px 0 10px" }}>
                Geri gelen ürün iade olarak kaydedildi ama yeni ürünün
                ödemesi/fişi alınamadı. Tekrar iade yapmayın; aşağıdan ödemeyi
                tamamlayın.
              </p>
              <button
                type="button"
                className="btn btn--primary btn--block"
                disabled={odemeyiTamamla.isPending}
                onClick={() => odemeyiTamamla.mutate(yarim)}
              >
                {odemeyiTamamla.isPending ? "Alınıyor…" : "Ödemeyi tamamla"}
              </button>
            </div>
          )}
          {sekme === "musteri" && !customerId && !secili && (
            <div className="empty">
              Soldan müşteriyi seçin — aldığı ürünler burada listelenir.
            </div>
          )}
          {sekme === "fis" && !secili && (
            <div className="empty">Soldan satışı seçin.</div>
          )}

          {seciliMusteri && !secili && (
            <div className="card" style={{ padding: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h2 style={{ margin: 0 }}>{seciliMusteri.name}</h2>
                  <p className="hint" style={{ margin: "4px 0 0" }}>
                    {seciliMusteri.phone
                      ? formatTelefon(seciliMusteri.phone)
                      : "Telefon yok"}{" "}
                    · {musteriSatislari.length} alışveriş
                  </p>
                </div>
              </div>
            </div>
          )}

          {customerId && history.isLoading && (
            <p className="hint">Yükleniyor…</p>
          )}

          {seciliMusteri &&
            !secili &&
            alinanlar.length === 0 &&
            !history.isLoading && (
              <div className="empty">Bu müşterinin kayıtlı alışverişi yok.</div>
            )}

          {seciliMusteri && !secili && alinanlar.length > 0 && (
            <div className="card" style={{ padding: 0, overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Aldığı ürün</th>
                    <th>Tarih</th>
                    <th>Fiş</th>
                    <th className="num">Adet</th>
                    <th className="num">Tutar</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {alinanlar.map(({ key, sale, line, kalan }) => (
                    <tr
                      key={key}
                      style={kalan === 0 ? { opacity: 0.55 } : undefined}
                    >
                      <td>
                        <div>{line.name}</div>
                        {(line.size || line.color) && (
                          <div
                            style={{ color: "var(--text-muted)", fontSize: 12 }}
                          >
                            {[line.size, line.color]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                        {kalan < line.quantity && (
                          <div style={{ fontSize: 12, fontWeight: 700 }}>
                            {kalan === 0
                              ? "İade edildi"
                              : `${line.quantity - kalan} adet iade edildi`}
                          </div>
                        )}
                      </td>
                      <td>{tarih(sale.closedAt ?? sale.createdAt)}</td>
                      <td>{sale.code}</td>
                      <td className="num">{line.quantity}</td>
                      <td className="num">{formatTRY(line.gross)}</td>
                      <td className="num">
                        <button
                          type="button"
                          className="btn btn--sm"
                          disabled={kalan === 0}
                          onClick={() => satisSec(sale.id)}
                        >
                          İade / değişim
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {secili && (
            <div className="card" style={{ padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <div>
                  <strong>{secili.code}</strong>
                  <div className="hint" style={{ margin: 0 }}>
                    {tarihSaat(secili.closedAt ?? secili.createdAt)} ·{" "}
                    {formatTRY(secili.total)}
                    {secili.account ? ` · ${secili.account.name}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    setSaleId("");
                    formuSifirla();
                  }}
                >
                  ← Geri
                </button>
              </div>

              {!secili.account && (
                <div className="field">
                  <button
                    type="button"
                    className="btn btn--block"
                    onClick={() => setMusteriEkle(true)}
                    disabled={musteriBagla.isPending}
                  >
                    👤 Bu satışa müşteri (telefon) ekle
                  </button>
                  <p className="hint">
                    Numara yazılırsa bu satış müşterinin listesine girer; bir
                    dahaki sefere fiş aramaya gerek kalmaz.
                  </p>
                </div>
              )}

              <div className="chiprow" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className={`chip chip--navy${type === "RETURN" ? " chip--active" : ""}`}
                  onClick={() => {
                    setType("RETURN");
                    setYeniUrunler([]);
                  }}
                >
                  İade
                </button>
                <button
                  type="button"
                  className={`chip chip--navy${type === "EXCHANGE" ? " chip--active" : ""}`}
                  onClick={() => {
                    setType("EXCHANGE");
                    // Degisimde kart iadesi yok: fark kasadan ya da cariden doner
                    setMethod(PaymentMethod.CASH);
                  }}
                >
                  Değişim
                </button>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label>Geri gelen ürünler</label>
                <table className="table" style={{ marginTop: 6 }}>
                  <tbody>
                    {secili.lines.map((line) => {
                      const adet = quantities[line.id] ?? 0;
                      const kalan = kalanlar[line.id] ?? line.quantity;
                      const iadeEdilmis = line.quantity - kalan;
                      return (
                        <tr
                          key={line.id}
                          style={kalan === 0 ? { opacity: 0.5 } : undefined}
                        >
                          <td>
                            <div>
                              {line.name}
                              {line.size || line.color ? (
                                <span style={{ color: "var(--text-muted)" }}>
                                  {" "}
                                  · {line.size ?? ""} {line.color ?? ""}
                                </span>
                              ) : null}
                            </div>
                            <div
                              style={{
                                color: "var(--text-muted)",
                                fontSize: 12,
                              }}
                            >
                              {line.quantity} adet satıldı
                              {iadeEdilmis > 0
                                ? ` · ${iadeEdilmis} adet iade edildi`
                                : ""}{" "}
                              · birim {formatTRY(birimTutar(line))}
                            </div>
                            {kalan === 0 && (
                              <div style={{ fontSize: 12, fontWeight: 700 }}>
                                Tamamen iade edildi
                              </div>
                            )}
                            {adet > 0 && (
                              <label
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  marginTop: 6,
                                  fontSize: 13,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={restock[line.id] ?? true}
                                  onChange={(event) =>
                                    setRestock((onceki) => ({
                                      ...onceki,
                                      [line.id]: event.target.checked,
                                    }))
                                  }
                                  style={{ width: 18, height: 18 }}
                                />
                                <span>
                                  Tekrar satılabilir (stoğa geri girsin)
                                </span>
                              </label>
                            )}
                          </td>
                          <td className="num" style={{ whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              className="btn btn--sm"
                              onClick={() => adetDegistir(line.id, kalan, -1)}
                              disabled={adet === 0}
                            >
                              −
                            </button>
                            <b
                              style={{ display: "inline-block", minWidth: 34 }}
                            >
                              {adet}
                            </b>
                            <button
                              type="button"
                              className="btn btn--sm"
                              onClick={() => adetDegistir(line.id, kalan, 1)}
                              disabled={adet >= kalan}
                            >
                              +
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="field">
                <label htmlFor="reason">Sebep</label>
                <input
                  id="reason"
                  className="input"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Beden olmadı, defolu, beğenmedi..."
                />
              </div>

              {degisim ? (
                <>
                  <div className="field">
                    <label htmlFor="yeni-barkod">Yerine verilen ürünler</label>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const kod = yeniBarkod.trim();
                        if (kod) yeniOkut.mutate(kod);
                      }}
                    >
                      <input
                        id="yeni-barkod"
                        className="input"
                        inputMode="numeric"
                        placeholder="Yeni ürünün barkodunu okutun..."
                        value={yeniBarkod}
                        onChange={(event) => setYeniBarkod(event.target.value)}
                        disabled={yeniOkut.isPending}
                      />
                    </form>
                    {yeniUrunler.length > 0 && (
                      <table className="table" style={{ marginTop: 6 }}>
                        <tbody>
                          {yeniUrunler.map((urun) => (
                            <tr key={urun.variantId}>
                              <td>
                                <div>
                                  {urun.name}
                                  <span style={{ color: "var(--text-muted)" }}>
                                    {" "}
                                    · {urun.size} {urun.color}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    color: "var(--text-muted)",
                                    fontSize: 12,
                                  }}
                                >
                                  birim {formatTRY(urun.price)} · stok{" "}
                                  {urun.stock}
                                </div>
                              </td>
                              <td
                                className="num"
                                style={{ whiteSpace: "nowrap" }}
                              >
                                <button
                                  type="button"
                                  className="btn btn--sm"
                                  onClick={() => yeniAdet(urun.variantId, -1)}
                                >
                                  −
                                </button>
                                <b
                                  style={{
                                    display: "inline-block",
                                    minWidth: 34,
                                  }}
                                >
                                  {urun.quantity}
                                </b>
                                <button
                                  type="button"
                                  className="btn btn--sm"
                                  onClick={() => yeniAdet(urun.variantId, 1)}
                                  disabled={urun.quantity >= urun.stock}
                                >
                                  +
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  <div className="totals__row">
                    <span>Geri gelen</span>
                    <strong className="num">{formatTRY(iadeToplam)}</strong>
                  </div>
                  <div className="totals__row">
                    <span>Yeni ürünler</span>
                    <strong className="num">{formatTRY(yeniToplam)}</strong>
                  </div>
                  <div className="totals__row" style={{ marginBottom: 12 }}>
                    <span>
                      {fark > 0
                        ? "Müşteri öder"
                        : fark < 0
                          ? "Müşteriye geri"
                          : "Fark"}
                    </span>
                    <strong className="num">{formatTRY(Math.abs(fark))}</strong>
                  </div>

                  {fark !== 0 && (
                    <div className="field">
                      <label>
                        {fark > 0
                          ? "Fark nasıl alındı?"
                          : "Fark nasıl geri verildi?"}
                      </label>
                      <div className="chiprow">
                        <button
                          type="button"
                          className={`chip${method === PaymentMethod.CASH ? " chip--active" : ""}`}
                          onClick={() => setMethod(PaymentMethod.CASH)}
                        >
                          Nakit
                        </button>
                        {fark > 0 && (
                          <button
                            type="button"
                            className={`chip${method === PaymentMethod.CARD ? " chip--active" : ""}`}
                            onClick={() => setMethod(PaymentMethod.CARD)}
                          >
                            Kredi Kartı
                          </button>
                        )}
                        {secili.account && (
                          <button
                            type="button"
                            className={`chip${method === PaymentMethod.ACCOUNT ? " chip--active" : ""}`}
                            onClick={() => setMethod(PaymentMethod.ACCOUNT)}
                          >
                            {fark > 0 ? "Cariye yaz" : "Cariden düş"} (
                            {secili.account.name})
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn--primary btn--block btn--lg"
                    disabled={
                      secilenAdet === 0 ||
                      yeniUrunler.length === 0 ||
                      reason.trim().length < 2 ||
                      degistir.isPending ||
                      Boolean(yarim) ||
                      (fark < 0 && method === PaymentMethod.CARD)
                    }
                    onClick={() => degistir.mutate()}
                  >
                    {degistir.isPending
                      ? "Kaydediliyor…"
                      : secilenAdet === 0
                        ? "Geri gelen ürünü seçin"
                        : yeniUrunler.length === 0
                          ? "Yeni ürünü okutun"
                          : "Değişimi tamamla"}
                  </button>
                </>
              ) : (
                <>
                  <div className="field">
                    <label>Para nasıl geri verildi?</label>
                    <div className="chiprow">
                      <button
                        type="button"
                        className={`chip${method === PaymentMethod.CASH ? " chip--active" : ""}`}
                        onClick={() => setMethod(PaymentMethod.CASH)}
                      >
                        Nakit
                      </button>
                      <button
                        type="button"
                        className={`chip${method === PaymentMethod.CARD ? " chip--active" : ""}`}
                        onClick={() => setMethod(PaymentMethod.CARD)}
                      >
                        Kredi Kartı
                      </button>
                      {secili.account && (
                        <button
                          type="button"
                          className={`chip${method === PaymentMethod.ACCOUNT ? " chip--active" : ""}`}
                          onClick={() => setMethod(PaymentMethod.ACCOUNT)}
                        >
                          Cariden düş ({secili.account.name})
                        </button>
                      )}
                    </div>
                    <p className="hint">
                      Nakit seçilirse tutar kasadan düşülür ve gün sonu
                      sayımında beklenen tutar buna göre hesaplanır.
                    </p>
                  </div>

                  <div className="totals__row" style={{ marginBottom: 12 }}>
                    <span>İade tutarı</span>
                    <strong className="num">{formatTRY(iadeToplam)}</strong>
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary btn--block btn--lg"
                    disabled={
                      secilenAdet === 0 ||
                      reason.trim().length < 2 ||
                      submit.isPending
                    }
                    onClick={() => submit.mutate()}
                  >
                    {submit.isPending ? "Kaydediliyor…" : "İadeyi kaydet"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {musteriEkle && (
        <CariSecici
          mode="musteri"
          selectedId={null}
          onSelect={(account) => {
            setMusteriEkle(false);
            if (account) musteriBagla.mutate(account.id);
          }}
          onClose={() => setMusteriEkle(false)}
        />
      )}
    </div>
  );
}
