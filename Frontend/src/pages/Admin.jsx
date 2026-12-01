import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { fmt } from '../lib/format.js';

const ROLE_LABEL = { admin: 'مدیر سامانه', user: 'کاربر عادی' };
const roleLabel = (role) => ROLE_LABEL[role] || role;
const initial = (row) => (row.display_name || row.email || '?').trim().charAt(0);

/**
 * صفحه مدیریت حساب کاربران.
 * این صفحه فقط از APIهای /api/admin استفاده می‌کند که هیچ داده مالی برنمی‌گردانند؛
 * مجوز واقعی هم در Backend و بر پایه نقش ذخیره‌شده در پایگاه داده بررسی می‌شود.
 */
export default function Admin() {
  const { user } = useAuth();
  const { toast, confirm } = useUI();

  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const selfId = user?.id;
  const isSelf = (row) => row.id === selfId;

  const load = useCallback(async (q = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listAdminUsers({ q, limit: 200 });
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setRows([]);
      setError(err.message || 'دریافت فهرست کاربران انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(''); }, [load]);

  const stats = useMemo(() => ({
    total: rows.length,
    active: rows.filter((row) => row.is_active).length,
    admins: rows.filter((row) => row.role === 'admin').length,
  }), [rows]);

  const submitSearch = (event) => {
    event.preventDefault();
    const q = query.trim();
    setAppliedQuery(q);
    load(q);
  };

  const clearSearch = () => {
    setQuery('');
    setAppliedQuery('');
    load('');
  };

  const toggleStatus = async (row) => {
    const disabling = row.is_active;
    const ok = await confirm({
      title: disabling ? 'غیرفعال‌کردن حساب کاربر' : 'فعال‌کردن حساب کاربر',
      message: disabling
        ? `با غیرفعال‌کردن «${row.email}» ورود او مسدود و همه نشست‌های بازش باطل می‌شود. داده‌های مالی حذف نمی‌شوند.`
        : `با فعال‌کردن «${row.email}» دوباره امکان ورود به حساب فراهم می‌شود.`,
      confirmText: disabling ? 'غیرفعال‌کردن حساب' : 'فعال‌کردن حساب',
      danger: disabling,
    });
    if (!ok) return;
    setBusy(`${row.id}:status`);
    try {
      const updated = await api.setAdminUserStatus(row.id, !row.is_active);
      setRows((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast(disabling ? 'حساب کاربر غیرفعال شد و نشست‌های باز آن باطل شد.' : 'حساب کاربر فعال شد.');
    } catch (err) {
      toast(err.message || 'تغییر وضعیت حساب انجام نشد.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const revokeSessions = async (row) => {
    const ok = await confirm({
      title: 'باطل‌کردن نشست‌های کاربر',
      message: isSelf(row)
        ? 'با باطل‌کردن نشست‌های خودتان از حساب خارج می‌شوید و باید دوباره وارد شوید.'
        : `همه نشست‌های باز «${row.email}» باطل می‌شود و برای ادامه باید دوباره وارد شود.`,
      confirmText: 'باطل‌کردن نشست‌ها',
      danger: true,
    });
    if (!ok) return;
    setBusy(`${row.id}:sessions`);
    try {
      await api.revokeAdminUserSessions(row.id);
      toast('نشست‌های کاربر باطل شد.');
    } catch (err) {
      toast(err.message || 'باطل‌کردن نشست‌ها انجام نشد.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="app-view admin-page" id="view-admin">
      <nav className="breadcrumb" aria-label="مسیر صفحه">
        <ol>
          <li><Link to="/"><Icon name="home" />داشبورد</Link></li>
          <li className="sep" aria-hidden="true">/</li>
          <li aria-current="page">مدیریت کاربران</li>
        </ol>
      </nav>

      <div className="page-head">
        <div>
          <h1 tabIndex="-1">مدیریت کاربران</h1>
          <p>فقط چرخه حساب کاربران: فعال یا غیرفعال‌کردن و باطل‌کردن نشست‌ها.</p>
        </div>
        <div className="head-actions">
          <Link className="btn ghost" to="/about"><Icon name="info" />سیاست دسترسی</Link>
          <button className="btn primary" type="button" onClick={() => load(appliedQuery)} disabled={loading}>
            <Icon name="refresh-cw" />به‌روزرسانی فهرست
          </button>
        </div>
      </div>

      <div className="admin-guard" role="note">
        <span className="admin-guard-ic"><Icon name="shield-check" /></span>
        <div>
          <strong>دسترسی مدیریتی محدود</strong>
          <p>
            این بخش هیچ تراکنش، بودجه، گزارش یا تحلیل مالی کاربران را نمایش نمی‌دهد.
            نقش مدیر از پایگاه داده خوانده می‌شود و همه درخواست‌ها در Backend دوباره بررسی می‌شوند.
          </p>
        </div>
      </div>

      <section className="card admin-card" aria-labelledby="adminUsersTitle">
        <div className="card-head admin-card-head">
          <div>
            <div className="insight-eyebrow"><Icon name="users-round" />ADMIN · ACCOUNT LIFECYCLE</div>
            <h2 id="adminUsersTitle">حساب‌های کاربری</h2>
            <p>در فهرست فعلی: {fmt.digits(stats.total)} کاربر، {fmt.digits(stats.active)} فعال و {fmt.digits(stats.admins)} مدیر.</p>
          </div>
          <span className="admin-count-pill"><Icon name="database" />{fmt.digits(stats.total)} رکورد</span>
        </div>

        <form className="admin-search" role="search" onSubmit={submitSearch}>
          <Icon name="search" />
          <label className="sr-only" htmlFor="adminSearchInput">جست‌وجو با ایمیل کاربر</label>
          <input
            id="adminSearchInput"
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="جست‌وجو با ایمیل کاربر…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="btn primary sm" type="submit" disabled={loading}>جست‌وجو</button>
          {appliedQuery && (
            <button className="btn ghost sm" type="button" onClick={clearSearch} disabled={loading}>
              <Icon name="x" />پاک‌کردن
            </button>
          )}
        </form>

        {appliedQuery && !loading && !error && (
          <p className="admin-result-note">نتیجه جست‌وجو برای «{appliedQuery}»</p>
        )}

        {loading && <div className="analytics-state"><span className="app-loading-ring" /> در حال دریافت فهرست کاربران…</div>}
        {!loading && error && <div className="analytics-error" role="alert"><Icon name="alert-circle" />{error}</div>}

        {!loading && !error && (
          <div className="table-wrap">
            <table className="tx admin-table">
              <caption className="sr-only">فهرست حساب‌های کاربری و وضعیت آن‌ها</caption>
              <thead>
                <tr>
                  <th scope="col">کاربر</th>
                  <th scope="col">نقش</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">تاریخ ایجاد</th>
                  <th scope="col">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {!rows.length ? (
                  <tr><td colSpan={5} className="empty">کاربری با این مشخصات پیدا نشد.</td></tr>
                ) : rows.map((row) => (
                  <tr key={row.id} data-active={row.is_active ? 'true' : 'false'}>
                    <th scope="row" className="admin-user-cell">
                      <span className="admin-avatar" aria-hidden="true">{initial(row)}</span>
                      <span className="admin-user-meta">
                        <b>{row.display_name || 'بدون نام نمایشی'}</b>
                        <small dir="ltr">{row.email}</small>
                      </span>
                      {isSelf(row) && <span className="admin-you">شما</span>}
                    </th>
                    <td>
                      <span className={`admin-role ${row.role === 'admin' ? 'is-admin' : ''}`}>
                        <Icon name={row.role === 'admin' ? 'shield-check' : 'user-round'} />{roleLabel(row.role)}
                      </span>
                    </td>
                    <td>
                      <span className={`admin-status ${row.is_active ? 'is-active' : 'is-inactive'}`}>
                        <Icon name={row.is_active ? 'check-circle-2' : 'ban'} />
                        {row.is_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="admin-date">{fmt.stamp(row.created_at) || '—'}</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          className={`btn sm ${row.is_active ? 'ghost' : 'primary'}`}
                          type="button"
                          onClick={() => toggleStatus(row)}
                          disabled={busy !== null || (isSelf(row) && row.is_active)}
                          title={isSelf(row) && row.is_active ? 'مدیر سامانه نمی‌تواند حساب خودش را غیرفعال کند.' : undefined}
                        >
                          <Icon name={row.is_active ? 'user-x' : 'user-check'} />
                          {row.is_active ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
                        </button>
                        <button
                          className="btn ghost sm"
                          type="button"
                          onClick={() => revokeSessions(row)}
                          disabled={busy !== null}
                        >
                          <Icon name="key-round" />
                          {busy === `${row.id}:sessions` ? 'در حال ابطال…' : 'باطل‌کردن نشست‌ها'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card admin-card admin-help" aria-labelledby="adminHelpTitle">
        <div className="card-head">
          <div>
            <h2 id="adminHelpTitle"><Icon name="terminal" />ساخت و مدیریت مدیر از خط فرمان</h2>
            <p>نقش مدیر از مسیر ثبت‌نام عمومی قابل انتخاب نیست.</p>
          </div>
        </div>
        <p>
          اولین مدیر باید با اسکریپت مدیریت کاربران در Backend ساخته یا ارتقا داده شود. این کار
          مانع می‌شود کاربر عادی با ارسال درخواست به API، نقش مدیریتی بگیرد.
        </p>
        <pre className="admin-code" dir="ltr" aria-label="نمونه دستور ساخت مدیر">
{`python -m scripts.manage_users create-admin --email admin@example.com
python -m scripts.manage_users promote --email user@example.com
python -m scripts.manage_users disable --email user@example.com`}
        </pre>
      </section>
    </div>
  );
}
