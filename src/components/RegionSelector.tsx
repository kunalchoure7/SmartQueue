import React, { useMemo, useState } from 'react';
import { Loader2, LocateFixed, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export interface RegionSelection {
  country: string;
  state: string;
  district: string;
  city: string;
  locality: string;
}

interface RegionSelectorProps {
  value: RegionSelection;
  onChange: (next: RegionSelection) => void;
  showGpsButton?: boolean;
  onGpsLocated?: (coords: { lat: number; lng: number }) => void;
  gpsActive?: boolean;
  requiredFields?: boolean;
}

export const RegionSelector: React.FC<RegionSelectorProps> = ({
  value,
  onChange,
  showGpsButton = false,
  onGpsLocated,
  gpsActive = false,
  requiredFields = false,
}) => {
  const { countries, t } = useApp();
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsNote, setGpsNote] = useState('');

  const selectedCountry = useMemo(
    () => countries.find((c) => c.name === value.country) ?? countries[0],
    [countries, value.country]
  );

  const states = useMemo(() => selectedCountry?.states ?? [], [selectedCountry]);

  const selectedState = useMemo(
    () => states.find((s) => s.name === value.state),
    [states, value.state]
  );

  const districts = useMemo(() => selectedState?.districts ?? [], [selectedState]);

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.name === value.district),
    [districts, value.district]
  );

  const cities = useMemo(() => selectedDistrict?.cities ?? [], [selectedDistrict]);

  const selectedCity = useMemo(
    () => cities.find((c) => c.name === value.city),
    [cities, value.city]
  );

  const localities = useMemo(() => selectedCity?.localities ?? [], [selectedCity]);

  const handleUseLocation = () => {
    setGpsNote('');
    if (!navigator.geolocation || !onGpsLocated) {
      setGpsNote('Location services are unavailable in this browser. Choose your State & City below.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setGpsNote('');
        onGpsLocated({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setGpsLoading(false);
        setGpsNote('Location access was not granted — you can filter by State, District, City, and Locality below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const indianStates = states.filter((s) => s.type === 'state');
  const indianUTs = states.filter((s) => s.type === 'union_territory');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-400">
          Country · State / Union Territory (28 States &amp; 8 UTs) · District · City · Locality
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showGpsButton && onGpsLocated && (
            <button
              type="button"
              disabled={gpsLoading}
              onClick={handleUseLocation}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                gpsActive ? 'ql-neon-btn' : 'ql-btn-secondary'
              }`}
            >
              {gpsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              )}
              {gpsLoading ? 'Locating...' : gpsActive ? 'Nearby Location Active' : 'Find Nearby (Optional)'}
            </button>
          )}
          {(value.state || value.district || value.city || value.locality) && (
            <button
              type="button"
              onClick={() =>
                onChange({ country: value.country || 'India', state: '', district: '', city: '', locality: '' })
              }
              className="ql-btn-tertiary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {gpsNote && (
        <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
          {gpsNote}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* 1. Country */}
        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            {t('common.country')}
            {requiredFields && <span className="text-cyan-300 ml-0.5">*</span>}
          </label>
          <select
            required={requiredFields}
            value={value.country}
            onChange={(e) =>
              onChange({ country: e.target.value, state: '', district: '', city: '', locality: '' })
            }
            className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
          >
            {countries.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* 2. State / UT */}
        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            {t('common.state')}
            {requiredFields && <span className="text-cyan-300 ml-0.5">*</span>}
          </label>
          <select
            required={requiredFields}
            value={value.state}
            onChange={(e) =>
              onChange({ ...value, state: e.target.value, district: '', city: '', locality: '' })
            }
            className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
          >
            <option value="">All States &amp; UTs</option>
            {indianStates.length > 0 && (
              <optgroup label={`States (${indianStates.length})`}>
                {indianStates.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            )}
            {indianUTs.length > 0 && (
              <optgroup label={`Union Territories (${indianUTs.length})`}>
                {indianUTs.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* 3. District */}
        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            {t('common.district')}
            {requiredFields && <span className="text-cyan-300 ml-0.5">*</span>}
          </label>
          <select
            required={requiredFields}
            disabled={!value.state}
            value={value.district}
            onChange={(e) =>
              onChange({ ...value, district: e.target.value, city: '', locality: '' })
            }
            className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
          >
            <option value="">{value.state ? 'All Districts' : 'Select State first'}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* 4. City / Town */}
        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            {t('common.city')}
            {requiredFields && <span className="text-cyan-300 ml-0.5">*</span>}
          </label>
          <select
            required={requiredFields}
            disabled={!value.district}
            value={value.city}
            onChange={(e) =>
              onChange({ ...value, city: e.target.value, locality: '' })
            }
            className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
          >
            <option value="">{value.district ? 'All Cities / Towns' : 'Select District first'}</option>
            {cities.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* 5. Locality / Area */}
        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            {t('common.locality')}
            {requiredFields && <span className="text-cyan-300 ml-0.5">*</span>}
          </label>
          <select
            required={requiredFields}
            disabled={!value.city}
            value={value.locality}
            onChange={(e) => onChange({ ...value, locality: e.target.value })}
            className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
          >
            <option value="">{value.city ? 'All Localities' : 'Select City first'}</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.name}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
