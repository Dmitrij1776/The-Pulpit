---
name: Кафедра
description: "Веб-приложение для подготовки проповедей, коротких заметок и чтения с экрана."
colors:
  blue: "#185fdb"
  blue-strong: "#256cea"
  blue-bg: "#e7f1ff"
  quote: "#edf5ff"
  violet: "#7948d9"
  violet-bg: "#f1eaff"
  ink: "#172541"
  muted: "#64728a"
  subtle: "#586986"
  bg: "#f5f8fe"
  wash: "#deedff"
  haze: "#ece9ff"
  surface: "rgb(255 255 255 / 82%)"
  control: "rgb(255 255 255 / 84%)"
  panel: "#fff"
  strip: "#e6ecf6"
  tint: "#f1f5fb"
  line: "#e2e8f2"
  row-hover: "#f4f8ff"
  bar: "rgb(245 248 254 / 86%)"
  select: "#bbdbff"
  error: "#c02946"
  destructive: "#c62843"
  white: "#ffffff"
  sermon-ink: "#133263"
  note-ink: "#392562"
  dark-bg: "#11151f"
  dark-ink: "#edf3ff"
  dark-blue: "#8cbeff"
  dark-violet: "#c3a6ff"
  dark-panel: "#202838"
  dark-quote: "#1d304b"
  sepia-bg: "#f6efdf"
  sepia-ink: "#453628"
  sepia-blue: "#8b5018"
  sepia-violet: "#92443c"
  sepia-panel: "#fffbf1"
  sepia-quote: "#fbf1da"
  ink-blue: "#194ca9"
  ink-violet: "#6034ad"
  ink-green: "#236137"
  ink-teal: "#006167"
  ink-amber: "#854500"
  ink-red: "#ae2531"
  ink-rose: "#992269"
  paper-blue: "#dcecff"
  paper-violet: "#ebe2ff"
  paper-green: "#dcf3df"
  paper-teal: "#d2f3f1"
  paper-amber: "#fff0c8"
  paper-red: "#ffe2dc"
  paper-rose: "#ffe0ef"
  dark-ink-blue: "#9dc8ff"
  dark-ink-violet: "#d4bcff"
  dark-ink-green: "#9fe2ac"
  dark-ink-teal: "#85e4df"
  dark-ink-amber: "#ffd58a"
  dark-ink-red: "#ffaba9"
  dark-ink-rose: "#ffbadd"
  dark-paper-blue: "#203d60"
  dark-paper-violet: "#392e55"
  dark-paper-green: "#1d412f"
  dark-paper-teal: "#173d43"
  dark-paper-amber: "#46371d"
  dark-paper-red: "#4a292c"
  dark-paper-rose: "#4a2940"
  sepia-paper-blue: "#dee6e8"
  sepia-paper-violet: "#e7deeb"
  sepia-paper-green: "#e0ead1"
  sepia-paper-teal: "#d4e9dc"
  sepia-paper-amber: "#f9e3b2"
  sepia-paper-red: "#f9d9c8"
  sepia-paper-rose: "#f6dbe0"
typography:
  brand:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 685
    letterSpacing: "-.038em"
  create-name:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 627
    lineHeight: 1.115
    letterSpacing: "-.037em"
  entry-title:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 630
    lineHeight: 1.2
    letterSpacing: "-.036em"
  section:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 637
    lineHeight: 1.25
    letterSpacing: "-.032em"
  empty-title:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "1.31rem"
    fontWeight: 605
    letterSpacing: "-.025em"
  body:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  reading:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.61
  reading-sepia:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.61
  reference:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: "max(.975rem, calc(var(--reading-size) * .8))"
    fontWeight: 620
    lineHeight: 1.42
    letterSpacing: "-.012em"
  pill:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: ".957rem"
    fontWeight: 540
  filter:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: ".92rem"
    fontWeight: 500
  filter-selected:
    fontFamily: "'Onest Variable', system-ui, sans-serif"
    fontSize: ".92rem"
    fontWeight: 595
rounded:
  radius: "30px"
  compact: "25px"
  block: "24px"
  search: "22px"
  type-icon: "17px"
  input: "16px"
  filter: "99px"
  pill: "999px"
spacing:
  strip: "4px"
  icon-gap: "8px"
  pair-gap: "12px"
  tools-gap: "14px"
  section-gap: "20px"
  create-gap: "24px"
  library-gap: "46px"
components:
  create-sermon:
    textColor: "{colors.sermon-ink}"
    typography: "{typography.create-name}"
    rounded: "{rounded.radius}"
    padding: "6.4% 7%"
  create-note:
    textColor: "{colors.note-ink}"
    typography: "{typography.create-name}"
    rounded: "{rounded.radius}"
    padding: "6.4% 7%"
  button-primary:
    backgroundColor: "{colors.blue-strong}"
    textColor: "{colors.white}"
    typography: "{typography.pill}"
    rounded: "{rounded.pill}"
    padding: "10px 21px"
  button-soft:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.ink}"
    typography: "{typography.pill}"
    rounded: "{rounded.pill}"
    padding: "10px 8px"
  button-subtle:
    backgroundColor: "{colors.blue-bg}"
    textColor: "{colors.blue}"
    rounded: "{rounded.pill}"
    padding: "9px 18px"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "{colors.white}"
    typography: "{typography.pill}"
    rounded: "{rounded.pill}"
    padding: "10px 8px"
  button-round:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "48px"
  button-round-hover:
    backgroundColor: "{colors.row-hover}"
    textColor: "{colors.blue}"
  back:
    textColor: "{colors.blue}"
    rounded: "{rounded.pill}"
  filters:
    backgroundColor: "{colors.strip}"
    rounded: "{rounded.filter}"
    padding: "{spacing.strip}"
  filter:
    textColor: "{colors.subtle}"
    typography: "{typography.filter}"
    rounded: "{rounded.filter}"
    padding: "6px 19px"
  filter-selected:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.blue}"
    typography: "{typography.filter-selected}"
  search-field:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.muted}"
    rounded: "{rounded.search}"
    padding: "6px 10px 6px 20px"
  empty:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.radius}"
    padding: "38px 24px 42px"
  block:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.block}"
    padding: "24px 12px"
  quote:
    backgroundColor: "{colors.quote}"
    rounded: "{rounded.block}"
    padding: "24px 12px"
  reference-input:
    backgroundColor: "{colors.tint}"
    rounded: "{rounded.input}"
    padding: "14px"
---

# Design System: Кафедра

## Overview

**Creative North Star: "Открытая книга из голубого стекла"**

На главной странице «Кафедры» два предмета подсказывают, с чего начать. Кафедра с крестом ведет к проповеди, блокнот с ручкой ведёт к заметке. Мягкие градиенты, светящиеся края и упрощенные объемные символы передают характер ColorOS 16 Aquamorphic без волн и пузырьков. На телефоне обе кнопки остаются рядом, а иллюстрации поднимаются над подписями.

В редакторе внимание переходит к словам. Цветные акценты помогают найти ссылку на стих и отличить цитату от своего текста. В превью остаётся одна колонка для чтения. После начала прокрутки кнопка выхода исчезает, а касание экрана возвращает её.

**Key Characteristics:**

- Два равноправных действия с крупными предметными иллюстрациями.
- Общая поверхность для всех сохранённых записей.
- Круглые кнопки для инструментов и короткие подписи для команд.
- Одинаковый размер основного текста в редакторе и превью.

## Colors

Светлая тема сочетает голубой и лиловый с тёмными чернилами на почти белом фоне.

### Primary

- **Книжный синий** (`blue`) выделяет ссылки, номера стихов, выбранный фильтр и фокус. Более плотная заливка (`blue-strong`) служит фоном кнопки «Превью».
- **Голубая бумага** (`quote`) объединяет ссылку и текст стихов. Кнопка импорта и значок проповеди используют отдельную подложку (`blue-bg`).

### Secondary

- **Лиловый блокнот** (`violet`, `violet-bg`) связывает окно создания заметки с её значком в списке.
- **Красный** (`error`) отмечает ошибку и пункт удаления в меню. Заливка `destructive` появляется при подтверждении удаления.

### Neutral

- **Чернила** (`ink`) задают цвет основного текста. Для дат и подсказок служит `muted`, для подписи перевода и второго языка в паре служит `subtle`.
- **Воздух** (`bg`, `wash`, `haze`) образует фон главной страницы. Над ним видны полупрозрачные `surface` и `control`. Поля, меню и диалоги лежат на непрозрачной панели `panel`.

| Тема | Фон | Текст | Проповедь | Заметка | Цитата |
| --- | --- | --- | --- | --- | --- |
| Светлая | `bg` | `ink` | `blue` | `violet` | `quote` |
| Тёмная | `dark-bg` | `dark-ink` | `dark-blue` | `dark-violet` | `dark-quote` |
| Сепия | `sepia-bg` | `sepia-ink` | `sepia-blue` | `sepia-violet` | `sepia-quote` |

У бумажной темы «Сепия» тёплый фон, коричневые буквы и терракотовый акцент заметок. В тёмной теме градиенты и блики приглушены. В коде каждой темы достаточно сменить атрибут `data-theme` на корневом элементе. Полный набор переопределений хранится в `src/styles.css`.

### Named Rules

**The Цвет записи Rule.** На главной странице цвет плюса совпадает с цветом значка того же вида записи в библиотеке. Обе записи открываются в одном редакторе с общим цветом ссылок.

## Typography

Интерфейс набран вариативным Onest с запасными гарнитурами system-ui и sans-serif. Кириллица и латиница сохраняют близкую плотность в параллельных цитатах. В теме «Сепия» для чтения используется Georgia с заменой на Times New Roman или serif. Кнопки и заголовки превью сохраняют Onest.

### Hierarchy

- **Заголовок записи** (`entry-title`) крупнее названия приложения. На экране шириной 390 px он занимает 1.7rem.
- **Название приложения и действия** (`brand`, `create-name`) на широком экране одного размера. У действий две строки и более лёгкое начертание. На телефоне шириной 390 px подписи занимают 1.295rem.
- **Заголовки разделов** (`section`) объединяют библиотеку и диалоги. Внутри пустой панели используется меньший `empty-title`.
- **Текст** (`reading`, `reading-sepia`) регулируется от 16 до 36 px с шагом 1 px. Настройка меняет и авторский текст, и стихи. Заголовок внутри текстового блока крупнее основного текста в 1,22 раза.
- **Ссылка** (`reference`) стоит над стихом. Название перевода набрано в 0.77em от размера ссылки. Номера стихов в отрывке подняты над строкой.
- **Подписи** (`pill`, `filter`) короче основного текста и чуть плотнее. Выбранный сегмент получает начертание `filter-selected`. Время и показания ползунка набраны табличными цифрами.

**The Единый кегль Rule.** После перехода из редактора в превью кегль абзацев и цитат сохраняется. Межстрочный интервал равен 1,61 в обоих режимах.

## Layout

На широком экране главная страница и панель редактора занимают 88% окна до 1096 px. У текста свой предел в 840 px. В режиме чтения колонка ограничена меньшим из 68ch и 960 px. Между соседними фрагментами остаётся 1.2em, а под последним фрагментом есть место для прокрутки.

| Условия | Компоновка |
| --- | --- |
| От 1001 px по ширине и до 800 px по высоте | Верхнее поле сжимается до 28 px, отступ до библиотеки до 30 px. |
| До 1100 px | Ширина главной области составляет 91%, промежуток между действиями 18 px. |
| До 900 px | Ширина редактора также составляет 91%. Подпись состояния сохранения скрывается. |
| До 720 px | Боковые поля по 18 px. Изображения над подписями. В блоке инструменты переходят в ряд над текстом. |
| До 540 px | Промежуток между действиями 12 px. Фильтры занимают строку под заголовком. Диалог открывается снизу во всю ширину. |
| До 370 px | Боковые поля по 14 px. В кнопке «Превью» остаётся слово без пиктограммы. |

На экране 1440 × 900 каждое действие занимает 536 × 244 px с округлением до целого пикселя. На экране 390 × 844 оба окна занимают по 171 × 210 px. Для кнопок с пиктограммой типичен промежуток 8 px, для пары кнопок 12 px. На главной странице сверху и снизу учитываются безопасные зоны экрана.

## Elevation & Depth

На главной странице глубину дают мягкий градиент, светлый контур и тень под предметом. В редакторе мягкая тень отделяет блоки от фона. Закреплённая панель размывает содержимое под ней на 20 px, а подложка открытого диалога на 6 px.

**Shadow Vocabulary**

- **Поверхность** (`--shadow`, `0 9px 36px -12px rgb(34 68 122 / 9%)`) объединяет список записей и отделяет редактируемые блоки от фона.
- **Инструмент** (`--float`, `0 4px 16px -4px rgb(48 75 119 / 13%)`) выделяет круглую кнопку или уведомление. Обе переменные меняются вместе с темой.
- **Перенос** (`0 20px 50px #1228502c`) приподнимает блок на время перетаскивания.
- **Диалог** (`0 20px 64px #16275626`) отделяет настройки или подтверждение от затемнённого экрана.

**The Движение при действии Rule.** При нажатии иллюстрация опускается, а вставленная цитата появляется с небольшим сдвигом снизу. При включённом сокращении движения длительность переходов и анимаций сокращается до 0.01ms.

## Shapes

Окна создания, библиотека и диалоги используют общий радиус `radius`, который до 900 px меняется на `compact`. Кнопки с одной пиктограммой круглые, кнопки с текстом имеют форму капсулы. Редактируемые блоки скруглены на 24 px, на телефоне на 22 px. Строки списка разделены тонкой линией в 1 px.

## Components

### Создание записи

Каждое окно работает как одна кнопка. На широком экране в левом верхнем углу находится круг с плюсом, ниже подпись, справа кафедра или блокнот. При наведении окно поднимается на 3 px, а предмет слегка приподнимается. При нажатии окно опускается на 1 px и уменьшается до 98,9%. На телефоне плюс остаётся сверху слева.

### Библиотека и фильтры

При первом запуске библиотека пуста. В центре панели видны папка, сообщение об автосохранении и кнопка «Импортировать». Записи хранятся в этом браузере. Для переноса служит файл, который можно экспортировать и импортировать в настройках. В меню строки доступен экспорт одной записи.

В заполненном списке рядом с названием стоят значок вида записи, фрагмент текста и дата. Наведение выделяет название синим. Фильтр состоит из трёх сегментов на общей подложке. У выбранного сегмента есть собственная заливка, тень и состояние `aria-pressed`. При пустой выдаче поиска вместо импорта предлагается сбросить запрос.

### Кнопки и навигация

Круглые кнопки поиска и настроек имеют диаметр 48 px на компьютере и 43 px на телефоне. Из редактора ведёт назад стрелка с названием «Кафедра». На узком экране остаётся стрелка с доступным именем. У основной кнопки сплошная заливка, у импорта в пустой библиотеке светлая, у отмены нейтральная. Подтверждение удаления выделено красным.

При наведении круглая кнопка меняет заливку и цвет значка. Текстовая кнопка слегка темнеет и получает тень. Обычная кнопка при нажатии уменьшается до 96,7%. Клавиатурный фокус обозначен контуром 3 px с отступом 3 px. Недоступные кнопки имеют непрозрачность 43%, в том числе экспорт пустой библиотеки.

### Поиск и редактирование

Поиск раскрывается над списком, при фокусе по контуру поля появляется кольцо 2 px. Клавиша Escape закрывает поиск. В редакторе по краям блока стоят ручка переноса и меню. Круглый плюс между блоками вставляет текст. На компьютере его видимый диаметр 32 px, область нажатия расширена на 6 px со всех сторон.

### Оформление блока

Закреплённая панель относится к блоку с синим контуром. Кнопки B, I, U и S меняют начертание внутри выделения. При повторном нажатии эффект снимается. Выделения в двух переводах независимы. В превью остаётся оформление, а панель и контур исчезают.

Масштаб от 70 до 200 % умножается на размер текста из настроек. Нажатие на процент восстанавливает 100 %. Палитра задаёт фон и цвет текста независимо. Для каждого из семи оттенков есть светлая подложка и тёмные буквы. При переходе в тёмную тему подложка темнеет, буквы становятся светлее. По умолчанию блок наследует цвета темы.

### Цитата

Ссылка на отдельной строке и Enter вставляют цитату. Если стих отсутствует, под строкой появляется сообщение об ошибке. У цитаты собственная подложка с открытой книгой и ссылкой над текстом. В параллельном режиме БКИ стоит первым, KJV под ним. Между переводами проходит линия с отступами по 20 px сверху и снизу.

### Настройки и чтение

Диалог шириной 456 px содержит три образца темы, ползунок с примером текста, выбор перевода и действия с файлами. Выбранная тема отмечена внутренним контуром 2 px, перевод отмечен галочкой. На телефоне нижняя панель сохраняет отступ для безопасной зоны. Превью скрывает инструменты блоков. В превью проповеди закреплен компактный стеклянный секундомер с табличными цифрами и круглой кнопкой запуска / паузы. Только на паузе капсула плавно расширяется, показывая остановку и сброс; при продолжении эти кнопки втягиваются. Он работает во всех темах, не исчезает при прокрутке и не показывается в заметках. Выйти можно по кнопке закрытия или клавише Escape.

## Do's and Don'ts

### Do:

- **Do** Оставляйте оба действия рядом и сохраняйте подписи в две строки.
- **Do** Применяйте выбранный размер текста к абзацам и стихам одновременно.
- **Do** Показывайте импорт при пустой библиотеке и сброс запроса при пустой выдаче поиска.

### Don't:

- **Don't** Не заполняйте новую библиотеку демонстрационными записями.
- **Don't** Не переносите ручки сортировки и меню редактирования в превью.
- **Don't** Не обозначайте вид записи одним цветом. Сохраняйте книгу или блокнот рядом с названием.
