import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const ALGORITHMS = [
  {
    id: 'wma',
    icon: 'trending-up',
    eyebrow: 'WMA · WEIGHTED MOVING AVERAGE',
    title: 'میانگین متحرک وزنی',
    input: 'مجموع هزینه ماه‌های کامل و دارای ثبت هزینه؛ سه ماه آخر با وزن ۱، ۲ و ۳.',
    output: 'یک برآورد پایه برای هزینه ماه آینده یا مبنای مقایسه با Prophet.',
    limit: 'روند فصلی و هزینه‌های نامنظم را مدل نمی‌کند. ماه بدون هیچ ثبت هزینه، صفر فرض نمی‌شود.',
    formula: '(۱×ماه اول + ۲×ماه دوم + ۳×ماه سوم) ÷ ۶',
  },
  {
    id: 'prophet',
    icon: 'sparkles',
    eyebrow: 'PROPHET · TIME SERIES',
    title: 'پیش‌بینی Prophet',
    input: 'حداقل ۲۴ ماه مشاهده‌شده و ۸ ماه فعال؛ در صورت وجود ۳۶ ماه، فصل‌مندی سالانه فعال می‌شود.',
    output: 'پیش‌بینی ماه‌های آینده همراه با بازه اطمینان ۸۰٪ و مقایسه با WMA.',
    limit: 'اگر تاریخچه کافی نباشد یا اجرای مدل ناموفق باشد، سامانه به WMA برمی‌گردد. خروجی تخمینی است، نه تضمین.',
    formula: 'Prophet با رشد خطی، فصل‌مندی افزودنی و بازه ۸۰٪',
  },
  {
    id: 'apriori',
    icon: 'network',
    eyebrow: 'APRIORI · ASSOCIATION RULES',
    title: 'کشف الگوهای هم‌وقوعی',
    input: 'هزینه‌های ماه‌های کامل؛ هر روز یا هر هفته شمسی (شروع شنبه) یک سبد از دسته‌ها.',
    output: 'قوانینی مانند «اگر خوراک، آنگاه حمل‌ونقل» همراه با Support، Confidence و Lift.',
    limit: 'هم‌زمانی ثبت را نشان می‌دهد و رابطه علت‌ومعلولی را اثبات نمی‌کند.',
    formula: 'Apriori با حداکثر ۳ قلم در هر مجموعه و آستانه‌های قابل تنظیم',
  },
  {
    id: 'kmeans',
    icon: 'chart-scatter',
    eyebrow: 'K-MEANS · CLUSTERING',
    title: 'خوشه‌بندی ماه‌های مالی',
    input: 'ماه‌های دارای تراکنش و ویژگی‌هایی مثل هزینه، نسبت هزینه به درآمد، نرخ پس‌انداز و سهم دسته‌ها.',
    output: 'گروه‌هایی از ماه‌های مشابه، از کم‌هزینه تا پرهزینه، همراه با امتیاز Silhouette.',
    limit: 'خوشه‌ها فقط از تاریخچه همین حساب ساخته می‌شوند. تعداد و کیفیت خوشه‌ها به داده کافی و متنوع نیاز دارد.',
    formula: 'StandardScaler + K-Means با random_state=42 و انتخاب K بر پایه Silhouette',
  },
];

export default function About() {
  return (
    <div className="app-view about-page" id="view-about">
      <nav className="breadcrumb" aria-label="مسیر صفحه">
        <ol>
          <li><Link to="/"><Icon name="home" />داشبورد</Link></li>
          <li className="sep" aria-hidden="true">/</li>
          <li aria-current="page">درباره Finova</li>
        </ol>
      </nav>

      <section className="about-hero">
        <div>
          <span className="about-kicker"><Icon name="info" />درباره Finova</span>
          <h1 tabIndex="-1">مدیریت مالی شخصی، با تحلیل قابل توضیح</h1>
          <p>
            Finova درآمدها و هزینه‌ها را ثبت می‌کند، بودجه ماهانه می‌سازد و با روش‌های آماری
            الگوهای مالی را نشان می‌دهد. هدف این صفحه این است که مشخص باشد هر عدد از چه داده‌ای،
            با چه روشی و با چه محدودیتی ساخته شده است.
          </p>
          <div className="about-actions">
            <Link className="btn primary" to="/expense-forecast"><Icon name="sparkles" />مشاهده پیش‌بینی</Link>
            <Link className="btn ghost" to="/insights"><Icon name="network" />تحلیل هوشمند</Link>
          </div>
        </div>
        <aside className="about-meta-card">
          <span>نسخه</span>
          <b>Finova 0.3.0</b>
          <span>پایگاه داده</span>
          <b>SQLite + SQLAlchemy</b>
          <span>Backend</span>
          <b>Python + FastAPI</b>
          <span>Frontend</span>
          <b>React + Vite</b>
        </aside>
      </section>

      <section className="card about-section" aria-labelledby="aboutFlowTitle">
        <div className="card-head">
          <div>
            <h2 id="aboutFlowTitle"><Icon name="database" />داده‌ها چگونه به تحلیل می‌رسند؟</h2>
            <p>مسیر داده از ثبت تراکنش تا نمایش نتیجه در رابط کاربری</p>
          </div>
        </div>
        <ol className="about-flow">
          <li><b>۱. ثبت داده</b><span>تراکنش‌های درآمد و هزینه، بودجه‌ها و دسته‌بندی‌ها در حساب خود کاربر ذخیره می‌شوند.</span></li>
          <li><b>۲. آماده‌سازی</b><span>تاریخ‌های میلادی به ماه شمسی تبدیل می‌شوند و ماه جاری ناقص کنار گذاشته می‌شود.</span></li>
          <li><b>۳. محاسبه</b><span>هر الگوریتم فقط روی داده‌های همان حساب اجرا می‌شود؛ داده کاربران ترکیب نمی‌شود.</span></li>
          <li><b>۴. نمایش</b><span>نتیجه همراه با روش، پارامترها، هشدار کمبود داده و محدودیت‌ها نمایش داده می‌شود.</span></li>
        </ol>
      </section>

      <section className="about-algorithms" aria-labelledby="aboutAlgoTitle">
        <div className="page-head about-section-head">
          <div>
            <h2 id="aboutAlgoTitle">الگوریتم‌ها و روش‌های محاسبه</h2>
            <p>ورودی، خروجی و محدودیت هر روش به‌صورت جداگانه</p>
          </div>
          <Link className="link-btn" to="/insights">دیدن تحلیل فعلی<Icon name="chevron-left" /></Link>
        </div>
        <div className="about-algo-grid">
          {ALGORITHMS.map((item) => (
            <article className="card about-algo-card" id={`about-${item.id}`} key={item.id}>
              <div className="insight-eyebrow"><Icon name={item.icon} />{item.eyebrow}</div>
              <h3>{item.title}</h3>
              <p className="about-formula"><Icon name="calculator" />{item.formula}</p>
              <dl>
                <div><dt>ورودی</dt><dd>{item.input}</dd></div>
                <div><dt>خروجی</dt><dd>{item.output}</dd></div>
                <div><dt>محدودیت</dt><dd>{item.limit}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section className="card about-section" aria-labelledby="aboutMetricsTitle">
        <div className="card-head">
          <div>
            <h2 id="aboutMetricsTitle"><Icon name="book-open" />معیارهای Apriori به زبان ساده</h2>
            <p>این معیارها در صفحه تحلیل هوشمند نمایش داده می‌شوند</p>
          </div>
        </div>
        <div className="about-metrics">
          <div><b>Support</b><span>در چند درصد از سبدها، این ترکیب دسته‌ها با هم دیده شده است.</span></div>
          <div><b>Confidence</b><span>اگر دسته اول ثبت شود، با چه احتمالی دسته دوم هم در همان سبد هست.</span></div>
          <div><b>Lift</b><span>بیشتر از ۱ یعنی هم‌وقوعی بیشتر از حالت تصادفی است؛ دلیل علّی نیست.</span></div>
          <div><b>Occurrences</b><span>تعداد واقعی سبدهایی که قانون در آن‌ها تکرار شده است.</span></div>
        </div>
      </section>

      <section className="card about-section about-privacy" aria-labelledby="aboutPrivacyTitle">
        <div className="card-head">
          <div>
            <h2 id="aboutPrivacyTitle"><Icon name="shield-check" />حریم خصوصی و دسترسی</h2>
            <p>نقش کاربر عادی و نقش مدیر سامانه</p>
          </div>
        </div>
        <ul className="about-privacy-list">
          <li><Icon name="user-round" /><span><b>کاربر عادی</b> فقط به درآمدها، هزینه‌ها، بودجه‌ها، گزارش‌ها و تحلیل‌های حساب خودش دسترسی دارد.</span></li>
          <li><Icon name="lock-keyhole" /><span>شناسه کاربر از نشست امن سرور خوانده می‌شود؛ هیچ APIای شناسه کاربر را از Query یا Body نمی‌پذیرد.</span></li>
          <li><Icon name="shield-check" /><span><b>مدیر سامانه</b> فقط وضعیت حساب کاربران را مدیریت می‌کند و به‌صورت پیش‌فرض به جزئیات مالی آن‌ها دسترسی ندارد.</span></li>
          <li><Icon name="server" /><span>نشست در Cookie HttpOnly نگه داشته می‌شود و درخواست‌های تغییردهنده با CSRF محافظت می‌شوند.</span></li>
        </ul>
      </section>

      <section className="card about-section" aria-labelledby="aboutStatusTitle">
        <div className="card-head">
          <div>
            <h2 id="aboutStatusTitle"><Icon name="layers" />وضعیت قابلیت‌ها</h2>
            <p>موجود بودن تحلیل به نصب وابستگی‌ها و کافی‌بودن داده بستگی دارد</p>
          </div>
        </div>
        <ul className="about-status-list">
          <li><b>Prophet</b><span>در صورت نصب بودن و داشتن تاریخچه کافی فعال است؛ در غیر این صورت WMA جایگزین می‌شود.</span></li>
          <li><b>Apriori</b><span>برای نمایش قانون به حداقل دو دسته متفاوت و سبدهای تکرارشده نیاز دارد.</span></li>
          <li><b>K-Means</b><span>برای خوشه‌بندی معنادار به حداقل ۱۲ ماه فعال نیاز دارد.</span></li>
          <li><b>خروجی‌ها</b><span>همه تحلیل‌ها تخمینی و آموزشی‌اند و توصیه مالی قطعی محسوب نمی‌شوند.</span></li>
        </ul>
        <p className="about-footnote">
          برای مشاهده روش پیش‌بینی هر صفحه، به کارت «روش و محدودیت‌ها» در صفحه پیش‌بینی هزینه‌ها
          و کارت «روش و پارامترها» در صفحه تحلیل هوشمند مراجعه کنید.
        </p>
      </section>
    </div>
  );
}
