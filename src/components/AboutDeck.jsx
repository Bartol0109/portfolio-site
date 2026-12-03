import { useLanguage } from '../i18n/LanguageContext'

export default function AboutDeck() {
  const { t } = useLanguage()

  return (
    <div className="about-copy">
      {t.about.sections.map((section) => (
        <section key={section.title} className="about-block">
          <h3 className="about-block-title">{section.title}</h3>
          {section.body ? <p className="about-block-body">{section.body}</p> : null}
          {section.items ? (
            <ul className="about-list">
              {section.items.map((item) => (
                <li key={item.name}>
                  {item.name}: {item.text}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
      <p className="about-site">{t.about.site}</p>
    </div>
  )
}
