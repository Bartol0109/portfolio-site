import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { contactFormAction, CONTACT_ENDPOINT, shouldBlockRequest } from '../src/lib/devGuard.js'
import { translations } from '../src/i18n/translations.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

function shape(value, prefix = '') {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => shape(item, `${prefix}[${index}]`))
  }
  if (value && typeof value === 'object') {
    return Object.keys(value).flatMap((key) => shape(value[key], prefix ? `${prefix}.${key}` : key))
  }
  return [prefix]
}

test('local preview does not give the contact form a production action', () => {
  assert.equal(contactFormAction(true), undefined)
  assert.equal(contactFormAction(false), CONTACT_ENDPOINT)
})

test('dev guard blocks mutations and cross-origin reads', () => {
  const pageOrigin = 'http://127.0.0.1:5174'
  assert.equal(shouldBlockRequest({ dev: true, method: 'POST', url: '/api/admin/login.php', pageOrigin }), true)
  assert.equal(shouldBlockRequest({ dev: true, method: 'DELETE', url: '/api/portfolio.php?id=1', pageOrigin }), true)
  assert.equal(shouldBlockRequest({ dev: true, method: 'GET', url: '/api/portfolio.php', pageOrigin }), false)
  assert.equal(shouldBlockRequest({
    dev: true,
    method: 'GET',
    url: 'https://visoradigital.com.hr/api/portfolio.php',
    pageOrigin,
  }), true)
  assert.equal(shouldBlockRequest({
    dev: false,
    method: 'POST',
    url: CONTACT_ENDPOINT,
    pageOrigin: 'https://visoradigital.com.hr',
  }), false)
})

test('public navigation has no admin link and the login route stays', () => {
  const header = read('src/components/Header.jsx')
  const app = read('src/App.jsx')
  assert.doesNotMatch(header, /t\.nav\.admin/)
  assert.doesNotMatch(header, /to="\/admin/)
  assert.match(header, /navigate\('\/admin\/login'\)/)
  assert.match(header, /aria-controls="site-nav"/)
  assert.match(header, /aria-expanded=/)
  assert.match(header, /Profilna\.jpg/)
  assert.match(app, /path="admin\/login"/)
  const css = read('src/index.css')
  assert.match(css, /translateX\(-105%\)/)
  assert.match(css, /prefers-reduced-motion: reduce/)
})

test('hero no longer mounts the orbit or the play watermark', () => {
  const home = read('src/pages/Home.jsx')
  assert.doesNotMatch(home, /HeroOrbit|GradientText|bg-watermark/)
  assert.match(home, /contactFormAction/)
  assert.match(home, /Bartol Barać/)
})

test('the CV download is linked and the deploy copies that PDF', () => {
  const home = read('src/pages/Home.jsx')
  assert.match(home, /href="\/Bartol-Barac-CV\.pdf"/)
  assert.match(home, /download="Bartol-Barac-CV\.pdf"/)
  assert.match(home, /t\.hero\.cv/)
  assert.equal(translations.en.hero.cv, 'Download CV')
  assert.match(read('.cpanel.yml'), /\/bin\/cp Bartol-Barac-CV\.pdf \$DEPLOYPATH/)
  assert.match(read('deploy.mjs'), /Bartol-Barac-CV\.pdf/)
  assert.match(read('vite.config.js'), /copyCv/)
  const pdf = fs.readFileSync(path.join(root, 'Bartol-Barac-CV.pdf'))
  assert.equal(
    crypto.createHash('sha256').update(pdf).digest('hex'),
    '9d454730a3eaaa88aa4c8e77e03cb91682b55a0468fb2aa9880cb02a14db5c47',
  )
})

test('public responses set basic security headers and uploads cannot run scripts', () => {
  const htaccess = read('.htaccess')
  assert.match(htaccess, /X-Content-Type-Options "nosniff"/)
  assert.match(htaccess, /X-Frame-Options "DENY"/)
  assert.match(htaccess, /Strict-Transport-Security/)
  assert.match(htaccess, /RewriteCond %\{HTTPS\} !=on/)
  assert.match(htaccess, /Options -Indexes/)
  for (const dir of ['blog-uploads/.htaccess', 'portfolio-uploads/.htaccess']) {
    const rules = read(dir)
    assert.match(rules, /php\|phtml/)
    assert.match(rules, /Require all denied/)
    assert.match(rules, /Options -Indexes -ExecCGI/)
  }
  assert.match(read('api/.htaccess'), /config\.\*/)
  assert.match(read('api/db.php'), /error_log/)
  assert.doesNotMatch(read('api/db.php'), /"message" => \$e->getMessage\(\)/)
  assert.match(read('api/admin/login.php'), /login_is_limited/)
  assert.match(read('api/admin/login.php'), /session_regenerate_id\(true\)/)
  assert.match(read('api/portfolio/links.php'), /http", "https"/)
})

test('vite dev server refuses API writes', () => {
  const config = read('vite.config.js')
  assert.match(config, /devWriteGuard/)
  assert.match(config, /statusCode = 403/)
})

test('Croatian and English expose the same copy structure', () => {
  assert.deepEqual(shape(translations.en), shape(translations.hr))
  assert.equal(translations.en.about.sections.length, 2)
  assert.equal(translations.en.about.sections[1].items.length, 11)
  assert.equal(translations.en.about.sections[0].title, 'About me')
  assert.equal(translations.en.about.sections[1].title, 'How I learned what I use')
  assert.match(translations.en.about.site, /React, Vite and Tailwind CSS/)
  assert.equal(translations.en.selected.all, 'See all')
  assert.match(read('src/pages/Home.jsx'), /pick-list/)
  assert.doesNotMatch(read('src/pages/Home.jsx'), /Selected work|Odabrani radovi|WorkShow|show-slide/)
  assert.doesNotMatch(read('src/index.css'), /\.show-slide/)
  assert.doesNotMatch(JSON.stringify(translations.en.selected) + JSON.stringify(translations.hr.selected), /Selected work|Odabrani radovi/)
  assert.doesNotMatch(JSON.stringify(translations.en.selected), /SHADA|Currently working on/)
  assert.doesNotMatch(read('src/pages/Home.jsx'), /current-work/)
  assert.doesNotMatch(read('src/index.css'), /current-work/)
  assert.match(translations.en.projects['12'].description, /currently in development/)
  assert.doesNotMatch(translations.en.projects['12'].description, /June 2026|lipanj 2026/)
  assert.doesNotMatch(translations.hr.projects['12'].description, /June 2026|lipanj 2026/)
  assert.equal(translations.en.orbit.skills.length, translations.hr.orbit.skills.length)
  assert.equal(translations.en.hero.desc, 'Available for work.')
  assert.equal(translations.hr.hero.desc, 'Dostupan za posao.')
  assert.equal(translations.en.hero.statementWord, 'work')
  assert.equal(translations.hr.hero.statementWord, 'posao')
  assert.equal(translations.en.hero.work, 'See the work')
  assert.equal(translations.hr.hero.work, 'Pogledaj radove')
  assert.deepEqual(translations.en.hero.kicker, [
    'All of my work in one place.',
    'This is an interactive CV.',
  ])
  assert.deepEqual(translations.hr.hero.kicker, [
    'Sav moj rad na jednom mjestu.',
    'Ovo je interaktivni CV.',
  ])
  const headlines = [
    translations.en.hero.desc,
    translations.hr.hero.desc,
    translations.en.titles.welcome,
    translations.hr.titles.welcome,
  ].join('\n')
  assert.doesNotMatch(headlines, /I code\.|Programiram|I build interfaces|Pravim sučelja/)
  assert.doesNotMatch(JSON.stringify(translations), /student|I study|Studiram|studira/i)
  assert.doesNotMatch(JSON.stringify(translations), /TypeScript|typescript/)
  assert.doesNotMatch(JSON.stringify(translations), /Five short notes|Photo coming|Slika stiže/)
})
