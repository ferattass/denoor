import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { DeviceType, Permission } from '@denoor/shared';
import { useAuth } from '../app/providers';
import { api } from '../lib/api';
import type { Shift } from '../lib/types';
import { DayEnd } from '../screens/shift/DayEnd';

/**
 * Kasa acilmadan satis ekrani acilmaz.
 *
 * Sunucu odemeyi zaten reddeder; ama sepeti doldurup odemede hata almak
 * yerine personel ekrana girer girmez kasayi acar. Dunden acik kalan kasa da
 * ayni sekilde once kapatilir. Yalnizca kasa cihazlarinda gecerli: garson
 * tableti para almaz, kendi kasasi yoktur.
 */
export function KasaKilidi({ children }: { children: ReactNode }) {
  const { session, can } = useAuth();
  const kasaCihazi =
    session?.device.type === DeviceType.CAFE_REGISTER ||
    session?.device.type === DeviceType.STORE_REGISTER;

  const shift = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: () => api.get<Shift | null>('/shifts/current'),
    enabled: kasaCihazi,
    refetchInterval: 60_000,
  });

  // Durum okunamazsa ekran kilitlenmez; son soz sunucunun
  if (!kasaCihazi || shift.isLoading || shift.isError) return <>{children}</>;
  if (shift.data && !shift.data.stale) return <>{children}</>;

  if (!can(Permission.SHIFT_OPEN)) {
    return (
      <div className="content">
        <div className="empty">
          <div className="empty__icon">🔒</div>
          Kasa açılmadan satış yapılamaz. Kasayı açma yetkisi olan birine haber verin.
        </div>
      </div>
    );
  }

  return <DayEnd />;
}
