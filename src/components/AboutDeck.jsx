import { Accordion } from 'radix-ui'
import { ChevronDown } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

export default function AboutDeck() {
  const { t } = useLanguage()
  const intro = t.about.sections.find((section) => section.body)
  const skills = t.about.sections.find((section) => section.items)

  return (
    <div className="flex flex-col gap-10">
      {intro ? (
        <div className="max-w-2xl">
          <h3 className="m-0 mb-3 text-[clamp(1.35rem,2vw,1.8rem)] font-medium tracking-[-0.04em] text-foreground">
            {intro.title}
          </h3>
          <p className="m-0 text-[1.0625rem] leading-relaxed text-foreground/80">
            {intro.body}
          </p>
        </div>
      ) : null}

      {skills ? (
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-[clamp(1.35rem,2vw,1.8rem)] font-medium tracking-[-0.04em] text-foreground">
            {skills.title}
          </h3>
          <Accordion.Root type="multiple" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {skills.items.map((item) => (
              <Accordion.Item
                key={item.name}
                value={item.name}
                className="overflow-hidden rounded-[12px] border border-border bg-card text-card-foreground transition-colors hover:border-foreground/35 data-open:border-accent"
              >
                <Accordion.Header className="flex">
                  <Accordion.Trigger className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 bg-transparent px-4 py-3 text-left text-base leading-snug font-medium tracking-[-0.03em] text-foreground data-open:[&_svg]:rotate-180">
                    <span>{item.name}</span>
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200" aria-hidden="true" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-closed:animate-accordion-up data-open:animate-accordion-down">
                  <p className="m-0 px-4 pt-1 pb-4 text-[0.98rem] leading-relaxed text-foreground/80">
                    {item.text}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      ) : null}

      <p className="m-0 max-w-3xl border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
        {t.about.site}
      </p>
    </div>
  )
}
