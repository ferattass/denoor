import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Permission, formatTRY } from "@denoor/shared";
import { useAuth, useToast } from "../../app/providers";
import { RangeFilter, useRange } from "../../components/RangeFilter";
import { api } from "../../lib/api";

interface CafeRow {
  name: string;
  category: string | null;
  quantity: number;
  treated: number;
  revenue: number;
  orders: number;
}

interface StoreRow {
  name: string;
  size: string | null;
  color: string | null;
  barcode: string | null;
  category: string | null;
  quantity: number;
  revenue: number;
  sales: number;
  returnedQuantity: number;
  returnedAmount: number;
  netQuantity: number;
  netRevenue: number;
}

interface UnsoldRow {
  id: string;
  name: string;
  price: number;
  category: string | null;
  stock?: number;
  lastSoldAt: string | null;
}

type Taraf = "kafe" | "magaza";

const sonSatis = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR") : "hiç satılmadı";

const adet = (value: number) =>
  value.toLocaleString("tr-TR", { maximumFractionDigits: 3 });

const ara = (value: string) => value.toLocaleLowerCase("tr-TR").trim();

/**
 * Urun bazli satis raporu.
 *
 * Kafe ve magaza AYRI sekmededir; ikisi farkli seyler satar ve toplami
 * anlamsizdir. Her cihaz yalnizca kendi tarafini gorur: kafe kasasi kafe
 * sekmesini, magaza tezgahi magaza sekmesini, yonetim ikisini de.
 *
 * Magaza tarafi beden/renk kirilimiyla gelir; "Ürün toplamı" bedenleri
 * tek satirda toplar. Iadeler dusulur, net adet ve net tutar ayrica yazar.
 */
export function ProductSales() {
  const { can } = useAuth();
  const toast = useToast();
  const kafeGorur = can(Permission.REPORT_CAFE);
  const magazaGorur =
    can(Permission.STORE_SELL) || can(Permission.REPORT_FINANCE);

  const [taraf, setTaraf] = useState<Taraf>(kafeGorur ? "kafe" : "magaza");
  const [arama, setArama] = useState("");
  const [bedenli, setBedenli] = useState(true);
  const { preset, range, choose, edit, query } = useRange("bugün");

  const kafe = useQuery({
    queryKey: ["reports", "product-sales", "cafe", query],
    queryFn: () => api.get<CafeRow[]>(`/reports/product-sales/cafe?${query}`),
    enabled: taraf === "kafe" && kafeGorur,
  });
  const magaza = useQuery({
    queryKey: ["reports", "product-sales", "store", query],
    queryFn: () => api.get<StoreRow[]>(`/reports/product-sales/store?${query}`),
    enabled: taraf === "magaza" && magazaGorur,
  });

  const satilmayan = useQuery({
    queryKey: ["reports", "unsold", taraf, query],
    queryFn: () =>
      api.get<UnsoldRow[]>(
        `/reports/unsold/${taraf === "kafe" ? "cafe" : "store"}?${query}`,
      ),
    enabled: taraf === "kafe" ? kafeGorur : magazaGorur,
  });
  const satilmayanSatirlar = useMemo(() => {
    const q = ara(arama);
    return (satilmayan.data ?? []).filter(
      (row) =>
        !q || ara(row.name).includes(q) || ara(row.category ?? "").includes(q),
    );
  }, [satilmayan.data, arama]);

  const kafeSatirlar = useMemo(() => {
    const q = ara(arama);
    return (kafe.data ?? []).filter(
      (row) =>
        !q || ara(row.name).includes(q) || ara(row.category ?? "").includes(q),
    );
  }, [kafe.data, arama]);

  const magazaSatirlar = useMemo(() => {
    const q = ara(arama);
    const filtreli = (magaza.data ?? []).filter(
      (row) =>
        !q ||
        [row.name, row.size, row.color, row.barcode, row.category].some(
          (alan) => ara(alan ?? "").includes(q),
        ),
    );
    if (bedenli) return filtreli;
    // Bedenler urun adinda toplanir
    const toplam = new Map<string, StoreRow>();
    for (const row of filtreli) {
      const mevcut = toplam.get(row.name);
      if (!mevcut) {
        toplam.set(row.name, {
          ...row,
          size: null,
          color: null,
          barcode: null,
        });
        continue;
      }
      mevcut.quantity += row.quantity;
      mevcut.revenue += row.revenue;
      mevcut.sales += row.sales;
      mevcut.returnedQuantity += row.returnedQuantity;
      mevcut.returnedAmount += row.returnedAmount;
      mevcut.netQuantity += row.netQuantity;
      mevcut.netRevenue += row.netRevenue;
    }
    return [...toplam.values()].sort((a, b) => b.netRevenue - a.netRevenue);
  }, [magaza.data, arama, bedenli]);

  const kafeToplam = kafeSatirlar.reduce(
    (t, row) => ({
      quantity: t.quantity + row.quantity,
      treated: t.treated + row.treated,
      revenue: t.revenue + row.revenue,
    }),
    { quantity: 0, treated: 0, revenue: 0 },
  );
  const magazaToplam = magazaSatirlar.reduce(
    (t, row) => ({
      quantity: t.quantity + row.quantity,
      revenue: t.revenue + row.revenue,
      returnedQuantity: t.returnedQuantity + row.returnedQuantity,
      returnedAmount: t.returnedAmount + row.returnedAmount,
      netQuantity: t.netQuantity + row.netQuantity,
      netRevenue: t.netRevenue + row.netRevenue,
    }),
    {
      quantity: 0,
      revenue: 0,
      returnedQuantity: 0,
      returnedAmount: 0,
      netQuantity: 0,
      netRevenue: 0,
    },
  );

  async function excel() {
    try {
      const XLSX = await import("xlsx");
      const tl = (kurus: number) => kurus / 100;
      const satirlar =
        taraf === "kafe"
          ? kafeSatirlar.map((row) => ({
              Ürün: row.name,
              Kategori: row.category ?? "",
              Adet: row.quantity,
              İkram: row.treated,
              "Tutar (TL)": tl(row.revenue),
              Adisyon: row.orders,
            }))
          : magazaSatirlar.map((row) => ({
              Ürün: row.name,
              ...(bedenli
                ? {
                    Beden: row.size ?? "",
                    Renk: row.color ?? "",
                    Barkod: row.barcode ?? "",
                  }
                : {}),
              Kategori: row.category ?? "",
              "Satılan adet": row.quantity,
              "Satış (TL)": tl(row.revenue),
              "İade adet": row.returnedQuantity,
              "İade (TL)": tl(row.returnedAmount),
              "Net adet": row.netQuantity,
              "Net (TL)": tl(row.netRevenue),
            }));
      const kitap = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        kitap,
        XLSX.utils.json_to_sheet(satirlar),
        taraf === "kafe" ? "Kafe" : "Mağaza",
      );
      XLSX.writeFile(
        kitap,
        `Urun Satislari ${taraf === "kafe" ? "Kafe" : "Magaza"} ${range.from}_${range.to}.xlsx`,
      );
    } catch {
      toast.show("Excel oluşturulamadı", "error");
    }
  }

  const yukleniyor = taraf === "kafe" ? kafe.isLoading : magaza.isLoading;
  const bos =
    taraf === "kafe" ? kafeSatirlar.length === 0 : magazaSatirlar.length === 0;

  return (
    <div className="content">
      <div className="page-head">
        <h1>Ürün Satışları</h1>
        {(kafe.isFetching || magaza.isFetching) && (
          <span className="badge badge--navy">yenileniyor</span>
        )}
      </div>

      {kafeGorur && magazaGorur && (
        <div className="chiprow" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`chip chip--navy${taraf === "kafe" ? " chip--active" : ""}`}
            onClick={() => setTaraf("kafe")}
          >
            ☕ Kafe
          </button>
          <button
            type="button"
            className={`chip chip--navy${taraf === "magaza" ? " chip--active" : ""}`}
            onClick={() => setTaraf("magaza")}
          >
            🧺 Mağaza
          </button>
        </div>
      )}

      <RangeFilter
        preset={preset}
        range={range}
        onChoose={choose}
        onEdit={edit}
      >
        <input
          className="input"
          type="search"
          placeholder={
            taraf === "kafe"
              ? "Ürün ya da kategori ara..."
              : "Ürün, beden, renk, barkod ara..."
          }
          value={arama}
          onChange={(event) => setArama(event.target.value)}
          style={{ minWidth: 200 }}
        />
        {taraf === "magaza" && (
          <button
            type="button"
            className="chip chip--navy"
            onClick={() => setBedenli((onceki) => !onceki)}
          >
            {bedenli ? "Ürün toplamı" : "Beden / renk kırılımı"}
          </button>
        )}
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => void excel()}
          disabled={bos}
        >
          📤 Excel
        </button>
      </RangeFilter>

      <div className="stat-grid">
        {taraf === "kafe" ? (
          <>
            <div className="stat">
              <div className="stat__label">Satılan adet</div>
              <div className="stat__value">{adet(kafeToplam.quantity)}</div>
              {kafeToplam.treated > 0 && (
                <div className="stat__hint">
                  + {adet(kafeToplam.treated)} ikram
                </div>
              )}
            </div>
            <div className="stat">
              <div className="stat__label">Tutar</div>
              <div className="stat__value">{formatTRY(kafeToplam.revenue)}</div>
            </div>
            <div className="stat">
              <div className="stat__label">Farklı ürün</div>
              <div className="stat__value">{kafeSatirlar.length}</div>
            </div>
          </>
        ) : (
          <>
            <div className="stat">
              <div className="stat__label">Net adet</div>
              <div className="stat__value">
                {adet(magazaToplam.netQuantity)}
              </div>
              <div className="stat__hint">
                {adet(magazaToplam.quantity)} satış ·{" "}
                {adet(magazaToplam.returnedQuantity)} iade
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">Net tutar</div>
              <div className="stat__value">
                {formatTRY(magazaToplam.netRevenue)}
              </div>
              <div className="stat__hint">
                {formatTRY(magazaToplam.revenue)} satış ·{" "}
                {formatTRY(magazaToplam.returnedAmount)} iade
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">
                {bedenli ? "Farklı beden/renk" : "Farklı ürün"}
              </div>
              <div className="stat__value">{magazaSatirlar.length}</div>
            </div>
          </>
        )}
      </div>

      {yukleniyor && <p className="hint">Yükleniyor…</p>}
      {!yukleniyor && bos && (
        <div className="empty">Bu aralıkta satış yok.</div>
      )}

      {!bos && taraf === "kafe" && (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Ürün</th>
                <th>Kategori</th>
                <th className="num">Adet</th>
                <th className="num">İkram</th>
                <th className="num">Tutar</th>
                <th className="num">Adisyon</th>
              </tr>
            </thead>
            <tbody>
              {kafeSatirlar.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td style={{ color: "var(--text-muted)" }}>
                    {row.category ?? "—"}
                  </td>
                  <td className="num">{adet(row.quantity)}</td>
                  <td className="num">
                    {row.treated > 0 ? adet(row.treated) : "—"}
                  </td>
                  <td className="num">{formatTRY(row.revenue)}</td>
                  <td className="num">{row.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!bos && taraf === "magaza" && (
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Ürün</th>
                {bedenli && <th>Beden / renk</th>}
                <th className="num">Satılan</th>
                <th className="num">Satış</th>
                <th className="num">İade</th>
                <th className="num">Net adet</th>
                <th className="num">Net tutar</th>
              </tr>
            </thead>
            <tbody>
              {magazaSatirlar.map((row) => (
                <tr
                  key={`${row.name}|${row.size ?? ""}|${row.color ?? ""}|${row.barcode ?? ""}`}
                >
                  <td>
                    <div>{row.name}</div>
                    {row.category && (
                      <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
                        {row.category}
                      </div>
                    )}
                  </td>
                  {bedenli && (
                    <td>
                      <div>
                        {[row.size, row.color].filter(Boolean).join(" · ") ||
                          "—"}
                      </div>
                      {row.barcode && (
                        <div
                          style={{ color: "var(--text-muted)", fontSize: 12 }}
                        >
                          {row.barcode}
                        </div>
                      )}
                    </td>
                  )}
                  <td className="num">{adet(row.quantity)}</td>
                  <td className="num">{formatTRY(row.revenue)}</td>
                  <td className="num">
                    {row.returnedQuantity > 0
                      ? `${adet(row.returnedQuantity)} · ${formatTRY(row.returnedAmount)}`
                      : "—"}
                  </td>
                  <td className="num">{adet(row.netQuantity)}</td>
                  <td className="num">
                    <strong>{formatTRY(row.netRevenue)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflowX: "auto", marginTop: 16 }}>
        <div className="card__body" style={{ paddingBottom: 0 }}>
          <p className="section-title" style={{ margin: 0 }}>
            Satılmayanlar ({satilmayanSatirlar.length})
          </p>
          <p style={{ color: "var(--text-muted)", margin: "2px 0 8px" }}>
            {taraf === "kafe"
              ? "Menüde olup bu aralıkta hiç satılmayan ürünler."
              : "Bu aralıkta tek adet bile satılmayan ürünler; stokta bekleyenler üstte."}
          </p>
        </div>
        {satilmayan.isLoading ? (
          <div className="empty">Yükleniyor...</div>
        ) : satilmayanSatirlar.length === 0 ? (
          <div className="empty">Her ürün en az bir kez satılmış 👍</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Ürün</th>
                <th>Kategori</th>
                <th className="num">Fiyat</th>
                {taraf === "magaza" && <th className="num">Stok</th>}
                <th className="num">Son satış</th>
              </tr>
            </thead>
            <tbody>
              {satilmayanSatirlar.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td style={{ color: "var(--text-muted)" }}>
                    {row.category ?? "—"}
                  </td>
                  <td className="num">{formatTRY(row.price)}</td>
                  {taraf === "magaza" && (
                    <td className="num">{row.stock ?? 0} adet</td>
                  )}
                  <td className="num" style={{ color: "var(--text-muted)" }}>
                    {sonSatis(row.lastSoldAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
