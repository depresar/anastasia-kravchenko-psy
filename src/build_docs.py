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

def lines(name):
    return (L / f"{name}.txt").read_text(encoding="utf-8").splitlines()

# --- политика ---
pl = lines("privacy")
start = next(i for i, l in enumerate(pl) if "1. Общие положения" in l)
body = render(parse(pl[start:]))
(ROOT / "docs/privacy.html").write_text(PAGE.format(
    title="Политика в отношении обработки персональных данных",
    meta="Утверждено: Кравченко Анастасия Александровна, ИНН 910610891327 · редакция от 25 января 2026 года",
    sub="<p class='doc__sub'>(конфиденциальность) пользователей сайта anastasiyapsy.ru</p>", body=body), encoding="utf-8")

# --- согласие (без паспортных данных и домашнего адреса) ---
cl = lines("consent")
start = next(i for i, l in enumerate(cl) if "Физическое лицо" in l)
blocks = parse(cl[start:])
(ROOT / "docs/consent.html").write_text(PAGE.format(
    title="Согласие на обработку персональных данных", meta="Кравченко Анастасия Александровна · ИНН 910610891327",
    sub="", body=render(blocks)), encoding="utf-8")

# --- оферта ---
ol = lines("offer")
s = next(i for i, l in enumerate(ol) if "1. Общие положения" in l)
e = next(i for i, l in enumerate(ol) if "Приложение № 1 Прайс-лист" in l and "к Договору" not in l and i > s + 50)
main = parse(ol[s:e])
a2 = next(i for i, l in enumerate(ol) if "Правила общения" in l and i > e + 5 and l.strip() == "Правила общения")
rules = parse(ol[a2 + 1:])
PRICE = [
    ("Психологическое консультирование", "Консультация", "онлайн / офлайн-сессия", "60–90 минут", "3 500 ₽"),
    ("Access Bars", "Энергетические и телесные практики", "офлайн-сессия", "90 минут", "7 000 ₽"),
    ("Access Facelift", "Энергетические и телесные практики", "офлайн-сессия", "90 минут", "8 000 ₽"),
    ("Разбор / консультация по 1 запросу", "Нумерология", "видео- или аудиозвонок, в Москве возможна личная встреча", "60–75 минут", "15 000 ₽"),
    ("Нумерологический разбор здоровья", "Нумерология", "PDF + видеоконсультация", "60–90 минут", "15 800 ₽"),
    ("Прогностика на всю жизнь (нумерология Майя)", "Прогностика", "PDF-документ", "10–14 дней", "25 000 ₽"),
    ("Планетарная прогностика", "Прогностика", "PDF-документ", "—", "8 500 ₽"),
    ("Полный нумерологический разбор личности", "Нумерология", "PDF-документ", "10–14 дней", "45 000 ₽"),
    ("Цветотерапия", "Нумерология", "онлайн или PDF", "—", "8 500 ₽"),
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
body = render(main) + table + "<h2>Приложение № 2. Правила общения</h2>" + render(rules)
(ROOT / "docs/offer.html").write_text(PAGE.format(
    title="Договор публичной оферты", meta="г. Москва · 25 января 2026 года",
    sub="<p class='doc__sub'>на оказание информационно-консультационных услуг</p>", body=body), encoding="utf-8")
print("docs ok")
