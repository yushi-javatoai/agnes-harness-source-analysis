import { ArrowDownOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { COURSE_LESSONS, COURSE_META, COURSE_VOLUMES, THREAD_STEPS } from '../course';
import { Reveal } from '../components/course/Reveal';

function HeroSeal() {
  return (
    <svg className="hero-seal" viewBox="0 0 420 420" role="img" aria-label="Agnes Harness 系统印章">
      <defs>
        <pattern id="seal-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0H0V28" fill="none" stroke="#F5EDDB" strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="418" height="418" rx="28" fill="#141414" stroke="#F5EDDB" strokeOpacity="0.18" />
      <rect x="1" y="1" width="418" height="418" rx="28" fill="url(#seal-grid)" />
      <circle cx="210" cy="210" r="148" fill="none" stroke="#FAC94A" strokeOpacity="0.28" strokeDasharray="3 8" />
      <g stroke="#FAC94A" strokeWidth="1.5" strokeOpacity="0.5">
        <path d="M210 92V150M210 270v58M92 210h58M270 210h58" />
        <path d="M126 126l42 42M252 252l42 42M294 126l-42 42M168 252l-42 42" strokeOpacity="0.24" />
      </g>
      <g fill="#1c1c1c" stroke="#F5EDDB" strokeWidth="2">
        <circle cx="210" cy="82" r="9" fill="#FAC94A" />
        <circle cx="210" cy="338" r="9" fill="#C0481E" />
        <circle cx="82" cy="210" r="9" fill="#3E6B8F" />
        <circle cx="338" cy="210" r="9" fill="#FAC94A" />
      </g>
      <text
        x="210"
        y="292"
        textAnchor="middle"
        fill="#F5EDDB"
        fontFamily="AlimamaShuHeiTi, Noto Sans SC, sans-serif"
        fontSize="250"
        fontWeight="900"
      >
        A
      </text>
      <g fontFamily="JetBrains Mono, monospace" fontSize="11.5" fill="#F5EDDB" fillOpacity="0.7" letterSpacing="2">
        <text x="210" y="58" textAnchor="middle">SDK</text>
        <text x="210" y="372" textAnchor="middle">LEDGER</text>
        <text x="24" y="214">HOST</text>
        <text x="352" y="214">CORE</text>
      </g>
      <text x="210" y="396" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#FAC94A" letterSpacing="3">
        AGH · SOURCE MAP
      </text>
    </svg>
  );
}

export function CourseHomePage() {
  const overview = COURSE_META;

  return (
    <main id="main" className="home-page">
      <section className="course-hero">
        <div className="course-hero__inner">
          <div className="course-hero__copy">
            <div className="course-hero__kicker">
              <span>AGNES HARNESS</span> · SOURCE ANALYSIS · {overview.repo.sourceCommit?.slice(0, 8) ?? 'SNAPSHOT'}
            </div>
            <h1 className="course-hero__title">
              <span className="course-hero__title-main">从一条提示，</span>
              <span className="course-hero__title-accent">读成一张系统地图</span>
            </h1>
            <p className="course-hero__lede">
              {overview.positioning} 把 70 个包、12 个核心模块与 5 条关键流程，拆成四卷 {COURSE_LESSONS.length} 讲；
              每一讲只回答一个接缝问题，并把结论落回固定 commit 的源码行号。
            </p>
            <div className="course-hero__actions">
              <Link className="btn btn-brand" to="/overview/">
                从第 1 讲出发 <ArrowRightOutlined />
              </Link>
              <a className="btn btn-ghost" href="#course-map">
                浏览课程地图 <ArrowDownOutlined />
              </a>
            </div>
            <dl className="course-hero__meta">
              <div>
                <dt>PACKAGES</dt>
                <dd>{overview.counts.packages}</dd>
              </div>
              <div>
                <dt>MODULES</dt>
                <dd>{overview.counts.modules}</dd>
              </div>
              <div>
                <dt>FLOWS</dt>
                <dd>{overview.counts.flows}</dd>
              </div>
              <div>
                <dt>LESSONS</dt>
                <dd>{COURSE_LESSONS.length}</dd>
              </div>
            </dl>
          </div>
          <div className="course-hero__brand">
            <span className="course-hero__sticker">PRE-ALPHA · 2026</span>
            <HeroSeal />
          </div>
        </div>
      </section>

      <section className="course-method">
        <div className="home-inner">
          <Reveal>
            <div className="section-kicker">ONE THREAD · 一条主线</div>
            <h2 className="home-title">从一条提示，走到一次可追溯的落账</h2>
            <p className="home-lede">
              客户端、daemon、Host、Core 与账本不是五个孤立名词。沿着一次请求的生命周期看，它们各自负责哪一段、在哪里交接，关系会自然显现。
            </p>
          </Reveal>
          <div className="method-loop">
            {THREAD_STEPS.map((step, index) => (
              <Reveal key={step.no} className="method-step" delay={index * 60}>
                <span className="method-step__no">{step.no}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                {index < THREAD_STEPS.length - 1 ? <span className="method-step__arrow">→</span> : null}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="course-interlude">
        <p>
          「别急着读函数——
          <span>先回答：谁拥有状态？谁只提供接缝？失败后谁来恢复？</span>」
        </p>
      </section>

      <section className="course-map" id="course-map">
        <div className="home-inner">
          <Reveal>
            <div className="section-kicker">CURRICULUM · 课程地图</div>
            <h2 className="home-title">四卷 · {COURSE_LESSONS.length} 讲</h2>
            <p className="home-lede">
              每一讲只解决一个关键疑问。建议按顺序阅读，因为后一讲会直接使用前一讲刚建立的接缝认识。
            </p>
          </Reveal>

          {COURSE_VOLUMES.map((volume) => (
            <div className="course-volume" key={volume.id}>
              <Reveal>
                <div className="course-volume__head" data-vol={volume.badge}>
                  <span className="course-volume__badge">{volume.badge}</span>
                  <h3>{volume.title}</h3>
                  <p>—— {volume.question}</p>
                  <Link to={volume.path}>进入卷首 →</Link>
                </div>
              </Reveal>
              <ol className="course-lesson-list">
                {volume.lessons.map((item, index) => (
                  <li key={item.key}>
                    <Reveal delay={Math.min(index * 40, 200)}>
                      <Link className="course-row" to={item.path}>
                        <span className="course-row__no">{item.no}</span>
                        <span className="course-row__main">
                          <strong>{item.title}</strong>
                          <small>{item.summary}</small>
                        </span>
                        <span className="course-row__chips">
                          {item.chips.map((chip, chipIndex) => (
                            <span className={`chip ${chipIndex > 0 ? 'chip--quiet' : ''}`.trim()} key={chip}>
                              {chip}
                            </span>
                          ))}
                        </span>
                        <ArrowRightOutlined className="course-row__arrow" />
                      </Link>
                    </Reveal>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
