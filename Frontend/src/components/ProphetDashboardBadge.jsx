import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { analyticsApi } from '../api/analytics.js';
import { fmt } from '../lib/format.js';

export default function ProphetDashboardBadge() {
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    analyticsApi.forecast({ horizon: 1, months: 36 })
      .then((data) => { if (alive) setResult(data); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const prediction = result?.predictions?.[0] || null;
  const method = result?.method === 'prophet' ? 'Prophet' : 'WMA';
  const display = prediction
    ? `${fmt.money(prediction.yhat)} تومان`
    : result
      ? 'داده کافی نیست'
      : failed
        ? 'در دسترس نیست'
        : 'در حال محاسبه…';
  const label = prediction ? `پیش‌بینی ${method}:` : 'پیش‌بینی هزینه:';

  return (
    <Link className="forecast-chip" to="/expense-forecast" title="مشاهده پیش‌بینی تفصیلی و روش محاسبه">
      <Icon name="sparkles" />
      <span>{label} <b>{display}</b></span>
    </Link>
  );
}
