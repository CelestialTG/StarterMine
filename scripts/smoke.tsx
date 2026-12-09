/**
 * SSR-смоук-тест страниц: рендерит каждую страницу в строку и проверяет,
 * что базовое содержимое на месте. Запуск: npx tsx scripts/smoke.tsx
 */
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import Home from '../src/pages/Home';
import About from '../src/pages/About';
import Roster from '../src/pages/Roster';
import Charter from '../src/pages/Charter';
import Apply from '../src/pages/Apply';
import ApplyForm from '../src/pages/ApplyForm';
import Stats from '../src/pages/Stats';
import News from '../src/pages/News';
import NotFound from '../src/pages/NotFound';

const pages: [string, React.ComponentType, string[]][] = [
  ['Home', Home, ['YZI', 'СИЛА В ЕДИНСТВЕ', 'Подать демо', 'О клане']],
  ['About', About, ['Принципы', 'Структура', 'Путь участника']],
  ['Roster', Roster, ['Player 01', 'Лидер', 'Фильтр по ролям']],
  ['Charter', Charter, ['Общие положения', 'Предупреждение', 'Устав']],
  ['Apply', Apply, ['ВСТУПИ В YZI', 'Требования к демо', 'этап']],
  ['ApplyForm', ApplyForm, ['Игровой ник', 'Steam-профиль', 'ОТПРАВИТЬ ЗАЯВКУ', 'демонстрационном режиме']],
  ['Stats', Stats, ['Обзор', 'Операции', 'Сравнение вайпов', 'Достижения']],
  ['News', News, ['Открыт набор', 'Набор', 'Документы']],
  ['NotFound', NotFound, ['404', 'не найдена']],
];

let failed = 0;
for (const [name, Page, expects] of pages) {
  try {
    const html = renderToString(
      <MemoryRouter initialEntries={['/']}>
        <Page />
      </MemoryRouter>,
    );
    const missing = expects.filter((needle) => !html.includes(needle));
    if (html.length < 500) {
      console.error(`✗ ${name}: подозрительно короткий HTML (${html.length} символов)`);
      failed++;
    } else if (missing.length > 0) {
      console.error(`✗ ${name}: не найдено в HTML: ${missing.join(', ')}`);
      failed++;
    } else {
      console.log(`✓ ${name}: ${html.length} символов, все ключевые фразы на месте`);
    }
  } catch (err) {
    console.error(`✗ ${name}: ошибка рендера —`, err);
    failed++;
  }
}

if (failed > 0) {
  console.error(`\nПровалено страниц: ${failed}`);
  process.exit(1);
}
console.log('\nВсе страницы отрендерились без ошибок.');

/* ---------------- Проверка логики валидации формы ---------------- */
const { validate, isValidUrl } = await import('../src/pages/ApplyForm');

const empty = {
  nickname: '', steam: '', age: '', experience: '', specialization: '',
  availability: '', demoLink: '', comment: '',
};

const cases: [string, Record<string, string>, number][] = [
  ['пустая форма → 7 ошибок', empty, 7],
  ['плохой URL Steam', { ...empty, nickname: 'Player 42', steam: 'не ссылка', age: '18-21', experience: 'experienced', specialization: 'pvp', availability: 'daily', demoLink: 'https://youtu.be/x' }, 1],
  ['короткий ник', { ...empty, nickname: 'Y', steam: 'https://steamcommunity.com/id/x', age: '18-21', experience: 'experienced', specialization: 'pvp', availability: 'daily', demoLink: 'https://youtu.be/x' }, 1],
  ['валидная форма → 0 ошибок', { nickname: 'Player 42', steam: 'https://steamcommunity.com/id/x', age: '18-21', experience: 'experienced', specialization: 'pvp', availability: 'daily', demoLink: 'https://youtu.be/x', comment: 'Всё привет' }, 0],
];

let formFailed = 0;
for (const [name, values, expected] of cases) {
  const count = Object.keys(validate(values as never)).length;
  if (count !== expected) {
    console.error(`✗ Форма — ${name}: ожидалось ${expected} ошибок, получено ${count}`);
    formFailed++;
  } else {
    console.log(`✓ Форма — ${name}`);
  }
}

if (!isValidUrl('https://x.com') || isValidUrl('ftp://x.com') || isValidUrl('x')) {
  console.error('✗ isValidUrl: неверная логика');
  formFailed++;
} else {
  console.log('✓ isValidUrl: https/http принимаются, мусор отклоняется');
}

if (formFailed > 0) {
  console.error(`\nПровалено проверок формы: ${formFailed}`);
  process.exit(1);
}
console.log('\nВсе проверки пройдены.');
