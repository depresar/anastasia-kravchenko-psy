# Сайт психолога Анастасии Кравченко

Статичный сайт (HTML + CSS + JS, без сборщиков) для GitHub Pages.

## Структура
- `index.html` — главная (собирается скриптом, руками не править)
- `src/index.template.html` — шаблон главной
- `src/build.py` — услуги, цены, описания, мини-разборы, дипломы → `python3 src/build.py`
- `src/build_docs.py` — юридические страницы из `src/legal/*.txt` → `python3 src/build_docs.py`
- `css/style.css`, `js/main.js` — стили и скрипты
- `img/`, `fonts/` — картинки и шрифты (Neutral Face, Caveat; Inter — Google Fonts)
- `docs/` — оферта, политика конфиденциальности, согласие на обработку ПД

## Как поменять цену или текст услуги
1. Открыть `src/build.py`, найти услугу, поправить.
2. Запустить `python3 src/build.py`.
3. Закоммитить — GitHub Pages обновится сам.
