#!/usr/bin/env python3
"""Генерация юридических страниц docs/*.html из текстов PDF (src/legal/*.txt, pdftotext -layout)."""
import re, html
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
L = ROOT / "src" / "legal"

def parse(lines):
    out, para = [], []
    def flush():
        if para:
            t = " ".join(para)
            t = re.sub(r"\s+", " ", t).replace("https:// ", "https://").strip()
            out.append(("p", t)); para.clear()
    for raw in lines:
        line = raw.replace("\f", "").rstrip()
        if not line.strip():
            continue
        lead = len(line) - len(line.lstrip())
        txt = line.strip()
        if lead >= 12 and re.match(r"^\d{1,2}\.\s+[А-ЯЁA-Z]", txt):
            flush(); out.append(("h2", txt)); continue
        if lead >= 4:
            flush()
        para.append(txt)
    flush()
    return out

def render(blocks):
    h = []
    for k, t in blocks:
        t = html.escape(t)
        t = re.sub(r"(gorelik\.a99@mail\.ru)", r'<a href="mailto:\1">\1</a>', t)
        h.append(f"<h2>{t}</h2>" if k == "h2" else f"<p>{t}</p>")
    return "\n".join(h)

PAGE = """<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Анастасия Кравченко</title><meta name="robots" content="noindex">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap&subset=cyrillic" rel="stylesheet">
<link rel="stylesheet" href="docs.css">
</head><body>
<header class="dh"><a href="../" class="dh__back">← На главную</a><span class="dh__mark">{LOGO}</span></header>
<main class="doc">
<p class="doc__meta">{meta}</p>
<h1>{title}</h1>
{sub}
{body}
</main>
<footer class="df">© <script>document.write(new Date().getFullYear())</script> Анастасия Кравченко · <a href="offer.html">Оферта</a> · <a href="privacy.html">Политика конфиденциальности</a> · <a href="consent.html">Согласие на обработку ПД</a></footer>
</body></html>"""

PAGE = PAGE.replace("{LOGO}", (ROOT / "src/logo.svg.html").read_text(encoding="utf-8").strip())


SITE = "https://anastasiyapsy.ru"
EDITION = "28 декабря 2026 года"

def fix(html, pairs, required=True):
    for a, b in pairs:
        n = html.count(a)
        assert n >= 1 or not required, ("правка не нашла текст", a[:80])
        html = html.replace(a, b)
    return html

FIX_COMMON = [
    ("кнопкой «Свяжись со мной»", "кнопкой «Записаться»"),
    ("кнопка «Свяжись со мной»", "кнопка «Записаться»"),
]
FIX_OFFER = [
    ("без НДС в связи с применением Исполнителем упрощенной системы налогообложения на основании главы 26.2 НК РФ.",
     "без НДС: Исполнитель применяет специальный налоговый режим «Налог на профессиональный доход» (Федеральный закон от 27.11.2018 № 422-ФЗ)."),
    ("Заказчик оказывает услуги Исполнителю следующими способами:", "Исполнитель оказывает услуги Заказчику следующими способами:"),
    ("в виде письменного разора", "в виде письменного разбора"),
    ("поступление денежных средств на расчетный счет Исполнителя.",
     "поступление денежных средств на счет Исполнителя, в том числе через платежный сервис Продамус (prodamus.ru)."),
    ("оказываются одновременно нескольким Заказчикам, Заказчик понимает это и соглашается с этим условием.",
     "оказываются Заказчику индивидуально."),
    ("онлайн- платформы https://prodamus.ru, используемой Исполнителем для оказания услуг по Договору, а также",
     "платежного сервиса https://prodamus.ru, используемого Исполнителем для приема оплаты по Договору, а также"),
    ("конфиденциальности), текст которой постоянно размещен в сети Интернет по адресу: https://anastasiyapsy.ru",
     "конфиденциальности), текст которой постоянно размещен в сети Интернет по адресу: https://anastasiyapsy.ru/docs/privacy.html"),
    ("находится на сайте Исполнителя по адресу: https://anastasiyapsy.ru", "находится на сайте Исполнителя по адресу: https://anastasiyapsy.ru/docs/offer.html"),
    ("пользователей с айт а, иную информацию, предусмот ренную", "пользователей сайта, иную информацию, предусмотренную"),
]
REKV = ("<h2>12. Реквизиты Исполнителя</h2><div class='rekv'>"
        "<p><b>Кравченко Анастасия Александровна</b></p>"
        "<p>Плательщик налога на профессиональный доход (самозанятая)</p>"
        "<p>ИНН 910610891327</p>"
        "<p>Телефон: <a href='tel:+79785689007'>+7 (978) 568-90-07</a></p>"
        "<p>E-mail: <a href='mailto:gorelik.a99@mail.ru'>gorelik.a99@mail.ru</a></p>"
        "<p>Сайт: <a href='https://anastasiyapsy.ru'>anastasiyapsy.ru</a></p></div>")
FIX_PRIVACY = [
    ("№ 149 «Об информационных", "№ 149-ФЗ «Об информационных"),
    ("(фамилия, имя, отчеством,", "(фамилия, имя, отчество,"),
    ("федеральними законами", "федеральными законами"),
    ("социальнойсети", "социальной сети"),
    ("использование;обезличивание", "использование; обезличивание"),
    ("от з ы ва , е с л и и н о е н е п р ед у с м от р е н о д о го в о р ом , с то р о н о й кото р о го ,",
     "отзыва, если иное не предусмотрено договором, стороной которого,"),
    ("в свободном доступе расположена в сети Интернет по адресу https://anastasiyapsy.ru",
     "в свободном доступе расположена в сети Интернет по адресу https://anastasiyapsy.ru/docs/privacy.html"),
]

def lines(name):
    return (L / f"{name}.txt").read_text(encoding="utf-8").splitlines()

# --- политика ---
pl = lines("privacy")
start = next(i for i, l in enumerate(pl) if "1. Общие положения" in l)
body = render(parse(pl[start:]))
(ROOT / "docs/privacy.html").write_text(PAGE.format(
    title="Политика в отношении обработки персональных данных",
    meta=f"Утверждено: Кравченко Анастасия Александровна, ИНН 910610891327 · редакция от {EDITION}",
    sub="<p class='doc__sub'>(конфиденциальность) пользователей сайта anastasiyapsy.ru</p>", body=fix(fix(body, FIX_COMMON, False), FIX_PRIVACY)), encoding="utf-8")

# --- согласие (без паспортных данных и домашнего адреса) ---
cl = lines("consent")
start = next(i for i, l in enumerate(cl) if "Физическое лицо" in l)
blocks = parse(cl[start:])
(ROOT / "docs/consent.html").write_text(PAGE.format(
    title="Согласие на обработку персональных данных", meta="Кравченко Анастасия Александровна · ИНН 910610891327",
    sub="", body=fix(render(blocks), FIX_COMMON, False)), encoding="utf-8")

# --- оферта ---
ol = lines("offer")
s = next(i for i, l in enumerate(ol) if "1. Общие положения" in l)
e = next(i for i, l in enumerate(ol) if "Приложение № 1 Прайс-лист" in l and "к Договору" not in l and i > s + 50)
main = parse(ol[s:e])
a2 = next(i for i, l in enumerate(ol) if "Правила общения" in l and i > e + 5 and l.strip() == "Правила общения")
rules = parse(ol[a2 + 1:])
PRICE = [
    ("Индивидуальная консультация", "Психологическое консультирование", "онлайн / офлайн-сессия", "60–90 минут", "3 500 ₽"),
    ("Access Bars", "Энергетические и телесные практики", "офлайн-сессия", "90 минут", "7 000 ₽"),
    ("Access Facelift", "Энергетические и телесные практики", "офлайн-сессия", "90 минут", "8 000 ₽"),
    ("Нумерологическая консультация по одному запросу", "Нумерология", "видео- или аудиозвонок, в Москве возможна личная встреча", "60–75 минут", "15 000 ₽"),
    ("Нумерологический разбор здоровья", "Нумерология", "PDF + видеоконсультация", "60–90 минут", "15 800 ₽"),
    ("Прогностика на всю жизнь (нумерология Майя)", "Прогностика", "PDF-документ", "10–14 дней", "25 000 ₽"),
    ("Планетарная прогностика", "Прогностика", "PDF-документ", "—", "8 500 ₽"),
    ("Полный нумерологический разбор личности", "Нумерология", "PDF-документ", "10–14 дней", "45 000 ₽"),
    ("Цветотерапия (доказана научно)", "Нумерология", "онлайн или PDF", "—", "8 500 ₽"),
    ("Бизнес-нумерология", "Нумерология", "онлайн / офлайн + PDF", "3–7 дней", "5 200 ₽"),
    ("Абонемент на краткий разбор ухажёров", "Нумерология", "PDF-документ", "—", "5 000 ₽"),
    ("Личный код здоровья", "Мини-разбор", "онлайн 30 минут + PDF", "3–7 дней", "4 500 ₽"),
    ("Кодировка здоровья", "Мини-разбор", "онлайн + PDF", "3–7 дней", "5 200 ₽"),
    ("Цвет здоровья", "Мини-разбор", "онлайн + PDF", "3–7 дней", "3 800 ₽"),
    ("Место силы", "Мини-разбор", "голосовые сообщения или документ", "3–7 дней", "3 800 ₽"),
    ("Камни здоровья", "Мини-разбор", "онлайн 30 минут + PDF", "3–7 дней", "2 500 ₽"),
    ("Растения здоровья", "Мини-разбор", "онлайн 30 минут + PDF", "3–7 дней", "2 500 ₽"),
]
rows = "".join(f"<tr><td>{i}</td><td>{a}</td><td>{b}</td><td>{c}</td><td>{d}</td><td>{p}</td></tr>" for i, (a, b, c, d, p) in enumerate(PRICE, 1))
table = ("<h2>Приложение № 1. Прайс-лист</h2><div class='tbl'><table><thead><tr><th>№</th><th>Услуга</th><th>Формат работы</th>"
         "<th>Формат проведения</th><th>Время / срок</th><th>Стоимость</th></tr></thead><tbody>" + rows + "</tbody></table></div>")
body = fix(render(main), FIX_OFFER) + REKV + table + "<h2>Приложение № 2. Правила общения</h2>" + render(rules)
(ROOT / "docs/offer.html").write_text(PAGE.format(
    title="Договор публичной оферты", meta=f"г. Москва · редакция от {EDITION}",
    sub="<p class='doc__sub'>на оказание информационно-консультационных услуг</p>", body=body), encoding="utf-8")
print("docs ok")
