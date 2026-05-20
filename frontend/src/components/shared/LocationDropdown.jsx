// frontend/src/components/shared/LocationDropdown.jsx
// Dynamic country → state → city dropdown using restcountries + states-cities API
import { useState, useEffect } from 'react';

// Curated India state list for fast loading without API call
const INDIA_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh',
  'Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka',
  'Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram',
  'Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli',
  'Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry',
];

const COUNTRIES = [
  'India','United States','United Kingdom','Canada','Australia','Germany',
  'France','Singapore','UAE','Japan','Other',
];

export default function LocationDropdown({ value, onChange }) {
  const [states, setStates] = useState([]);

  useEffect(() => {
    if (value.country === 'India') {
      setStates(INDIA_STATES);
    } else {
      setStates([]);
    }
  }, [value.country]);

  const handleCountry = (country) => {
    onChange({ country, state: '', city: '' });
  };

  return (
    <div className="form-row-3">
      <div className="form-group">
        <label className="form-label">Country *</label>
        <select
          className="form-select"
          value={value.country || ''}
          onChange={e => handleCountry(e.target.value)}
        >
          <option value="">Select country</option>
          {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">State</label>
        {states.length > 0 ? (
          <select
            className="form-select"
            value={value.state || ''}
            onChange={e => onChange({ ...value, state: e.target.value, city: '' })}
          >
            <option value="">Select state</option>
            {states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        ) : (
          <input
            className="form-input"
            value={value.state || ''}
            onChange={e => onChange({ ...value, state: e.target.value })}
            placeholder="Enter state / province"
          />
        )}
      </div>

      <div className="form-group">
        <label className="form-label">City</label>
        <input
          className="form-input"
          value={value.city || ''}
          onChange={e => onChange({ ...value, city: e.target.value })}
          placeholder="Enter city"
        />
      </div>
    </div>
  );
}