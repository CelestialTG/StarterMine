import { useRef, useState, type FormEvent } from 'react';
import { AppLink as Link } from '../components/ui/AppLink';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { DemoBadge, Section } from '../components/ui/primitives';
import { PageHeader } from '../components/ui/PageHeader';
import { Toast } from '../components/ui/Toast';
import {
  ageCategories,
  availabilityOptions,
  demoRequirements,
  experienceLevels,
  specializations,
} from '../data/demo';
import { usePageMeta } from '../hooks/useAppHooks';

type FieldName =
  | 'nickname'
  | 'steam'
  | 'age'
  | 'experience'
  | 'specialization'
  | 'availability'
  | 'demoLink'
  | 'comment';

type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;

const initialValues: Values = {
  nickname: '',
  steam: '',
  age: '',
  experience: '',
  specialization: '',
  availability: '',
  demoLink: '',
  comment: '',
};

export function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validate(values: Values): Errors {
  const errors: Errors = {};

  const nickname = values.nickname.trim();
  if (!nickname) errors.nickname = 'Укажи игровой ник.';
  else if (nickname.length < 2) errors.nickname = 'Ник должен содержать минимум 2 символа.';
  else if (nickname.length > 32) errors.nickname = 'Ник не должен превышать 32 символа.';

  const steam = values.steam.trim();
  if (!steam) errors.steam = 'Укажи ссылку на Steam-профиль.';
  else if (!isValidUrl(steam)) errors.steam = 'Ссылка должна быть корректным URL (https://…).';

  if (!values.age) errors.age = 'Выбери возрастную категорию.';
  if (!values.experience) errors.experience = 'Выбери уровень опыта.';
  if (!values.specialization) errors.specialization = 'Выбери основную специализацию.';
  if (!values.availability) errors.availability = 'Укажи доступность для совместной игры.';

  const demoLink = values.demoLink.trim();
  if (!demoLink) errors.demoLink = 'Приложи ссылку на демо-запись.';
  else if (!isValidUrl(demoLink)) errors.demoLink = 'Ссылка должна быть корректным URL (https://…).';

  if (values.comment.length > 1000) errors.comment = 'Комментарий не должен превышать 1000 символов.';

  return errors;
}

const fieldClass = (hasError: boolean) =>
  `mt-2 w-full rounded-xl border bg-white px-4 py-3 text-base text-ink outline-none transition-colors duration-150 placeholder:text-mist/70 ${
    hasError
      ? 'border-accent focus-visible:border-accent'
      : 'border-paper-300 focus-visible:border-sea-400'
  }`;

export default function ApplyForm() {
  usePageMeta(
    'Форма заявки — WORX TEAM',
    'Заявка на вступление в клан WRX. Демонстрационный режим: данные никуда не отправляются.',
  );

  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const setValue = (name: FieldName, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }

    setStatus('loading');
    window.setTimeout(() => {
      setStatus('success');
      setToast('Форма проверена — данные заполнены корректно (демо-режим, отправки нет).');
    }, 700);
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setStatus('idle');
    setToast(null);
  };

  return (
    <>
      <PageHeader
        eyebrow="Заявка"
        title="Форма подачи демо"
        lead="Заполни форму — и руководство рассмотрит твою кандидатуру после проверки материала."
      />

      <Section tone="light" className="!pt-12">
        {toast ? <Toast message={toast} onDismiss={() => setToast(null)} /> : null}
        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
          {/* ---------------------------------------------------------- Форма */}
          <div>
            {/* Честный режим демо */}
            <div
              role="note"
              className="mb-8 flex items-start gap-3 rounded-2xl border border-accent/35 bg-accent/8 p-5"
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <p className="font-semibold text-ink">Форма работает в демонстрационном режиме</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/70">
                  Заявка <strong>никуда не отправляется</strong> и не сохраняется — backend пока не
                  подключён. Введённые данные существуют только в твоём браузере.
                </p>
              </div>
              <DemoBadge />
            </div>

            {status === 'success' ? (
              /* Успешное состояние (честное) */
              <div
                role="status"
                className="card p-8"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sea/10 text-sea">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-sea">Заявка заполнена</h2>
                <p className="mt-3 leading-relaxed text-ink/75">
                  Все поля прошли проверку. Напоминаем: это <strong>демонстрационный режим</strong> —
                  данные не были переданы руководству и нигде не сохранены. В рабочей версии на этом
                  шаге заявка отправилась бы в клан, а ты получил бы уведомление о рассмотрении.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-primary" onClick={reset}>
                    Заполнить ещё раз
                  </button>
                  <Link to="/news" className="btn btn-secondary">
                    Смотреть новости
                  </Link>
                </div>
              </div>
            ) : (
              <form ref={formRef} onSubmit={onSubmit} noValidate className="card p-7 sm:p-9">
                <div className="grid gap-6 sm:grid-cols-2">
                  {/* Ник */}
                  <div className="sm:col-span-2">
                    <label htmlFor="nickname" className="text-sm font-semibold text-ink">
                      Игровой ник <span className="text-accent">*</span>
                    </label>
                    <input
                      id="nickname"
                      name="nickname"
                      type="text"
                      autoComplete="off"
                      placeholder="Например, Player 42"
                      value={values.nickname}
                      onChange={(e) => setValue('nickname', e.target.value)}
                      aria-invalid={Boolean(errors.nickname)}
                      aria-describedby={errors.nickname ? 'nickname-error' : undefined}
                      className={fieldClass(Boolean(errors.nickname))}
                    />
                    {errors.nickname ? (
                      <p id="nickname-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.nickname}
                      </p>
                    ) : null}
                  </div>

                  {/* Steam */}
                  <div className="sm:col-span-2">
                    <label htmlFor="steam" className="text-sm font-semibold text-ink">
                      Steam-профиль <span className="text-accent">*</span>
                    </label>
                    <input
                      id="steam"
                      name="steam"
                      type="url"
                      inputMode="url"
                      placeholder="https://steamcommunity.com/id/…"
                      value={values.steam}
                      onChange={(e) => setValue('steam', e.target.value)}
                      aria-invalid={Boolean(errors.steam)}
                      aria-describedby={errors.steam ? 'steam-error' : undefined}
                      className={fieldClass(Boolean(errors.steam))}
                    />
                    {errors.steam ? (
                      <p id="steam-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.steam}
                      </p>
                    ) : null}
                  </div>

                  {/* Возраст */}
                  <div>
                    <label htmlFor="age" className="text-sm font-semibold text-ink">
                      Возрастная категория <span className="text-accent">*</span>
                    </label>
                    <select
                      id="age"
                      name="age"
                      value={values.age}
                      onChange={(e) => setValue('age', e.target.value)}
                      aria-invalid={Boolean(errors.age)}
                      aria-describedby={errors.age ? 'age-error' : undefined}
                      className={fieldClass(Boolean(errors.age))}
                    >
                      {ageCategories.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {errors.age ? (
                      <p id="age-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.age}
                      </p>
                    ) : null}
                  </div>

                  {/* Опыт */}
                  <div>
                    <label htmlFor="experience" className="text-sm font-semibold text-ink">
                      Опыт игры в Rust <span className="text-accent">*</span>
                    </label>
                    <select
                      id="experience"
                      name="experience"
                      value={values.experience}
                      onChange={(e) => setValue('experience', e.target.value)}
                      aria-invalid={Boolean(errors.experience)}
                      aria-describedby={errors.experience ? 'experience-error' : undefined}
                      className={fieldClass(Boolean(errors.experience))}
                    >
                      {experienceLevels.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {errors.experience ? (
                      <p id="experience-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.experience}
                      </p>
                    ) : null}
                  </div>

                  {/* Специализация */}
                  <div>
                    <label htmlFor="specialization" className="text-sm font-semibold text-ink">
                      Основная специализация <span className="text-accent">*</span>
                    </label>
                    <select
                      id="specialization"
                      name="specialization"
                      value={values.specialization}
                      onChange={(e) => setValue('specialization', e.target.value)}
                      aria-invalid={Boolean(errors.specialization)}
                      aria-describedby={errors.specialization ? 'specialization-error' : undefined}
                      className={fieldClass(Boolean(errors.specialization))}
                    >
                      {specializations.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {errors.specialization ? (
                      <p id="specialization-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.specialization}
                      </p>
                    ) : null}
                  </div>

                  {/* Доступность */}
                  <div>
                    <label htmlFor="availability" className="text-sm font-semibold text-ink">
                      Доступность для совместной игры <span className="text-accent">*</span>
                    </label>
                    <select
                      id="availability"
                      name="availability"
                      value={values.availability}
                      onChange={(e) => setValue('availability', e.target.value)}
                      aria-invalid={Boolean(errors.availability)}
                      aria-describedby={errors.availability ? 'availability-error' : undefined}
                      className={fieldClass(Boolean(errors.availability))}
                    >
                      {availabilityOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {errors.availability ? (
                      <p id="availability-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.availability}
                      </p>
                    ) : null}
                  </div>

                  {/* Демо-ссылка */}
                  <div className="sm:col-span-2">
                    <label htmlFor="demoLink" className="text-sm font-semibold text-ink">
                      Ссылка на демо <span className="text-accent">*</span>
                    </label>
                    <input
                      id="demoLink"
                      name="demoLink"
                      type="url"
                      inputMode="url"
                      placeholder="https://youtube.com/watch?…"
                      value={values.demoLink}
                      onChange={(e) => setValue('demoLink', e.target.value)}
                      aria-invalid={Boolean(errors.demoLink)}
                      aria-describedby={errors.demoLink ? 'demoLink-error' : 'demoLink-hint'}
                      className={fieldClass(Boolean(errors.demoLink))}
                    />
                    {errors.demoLink ? (
                      <p id="demoLink-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.demoLink}
                      </p>
                    ) : (
                      <p id="demoLink-hint" className="mt-2 text-xs text-ink/55">
                        Видео должно быть доступно для просмотра без ограничений.
                      </p>
                    )}
                  </div>

                  {/* Комментарий */}
                  <div className="sm:col-span-2">
                    <label htmlFor="comment" className="text-sm font-semibold text-ink">
                      Дополнительная информация
                    </label>
                    <textarea
                      id="comment"
                      name="comment"
                      rows={4}
                      maxLength={1000}
                      placeholder="Расскажи о себе: опыт в кланах, удобное время, ожидания…"
                      value={values.comment}
                      onChange={(e) => setValue('comment', e.target.value)}
                      aria-invalid={Boolean(errors.comment)}
                      aria-describedby={errors.comment ? 'comment-error' : 'comment-hint'}
                      className={`${fieldClass(Boolean(errors.comment))} resize-y`}
                    />
                    <p id="comment-hint" className="mt-2 flex justify-between text-xs text-ink/55">
                      <span>Необязательное поле.</span>
                      <span className="num">{values.comment.length} / 1000</span>
                    </p>
                    {errors.comment ? (
                      <p id="comment-error" className="mt-2 flex items-center gap-1.5 text-sm text-accent">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        {errors.comment}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button type="submit" className="btn btn-primary" disabled={status === 'loading'}>
                    {status === 'loading' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Проверяем форму…
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        ОТПРАВИТЬ ЗАЯВКУ
                      </>
                    )}
                  </button>
                  <Link to="/apply" className="btn btn-secondary">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    К этапам отбора
                  </Link>
                </div>
              </form>
            )}
          </div>

          {/* ------------------------------------------------------- Сайдбар */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="card p-7">
              <h2 className="flex items-center gap-2.5 font-display text-lg font-semibold text-sea">
                <Info className="h-5 w-5 text-sea-400" aria-hidden="true" />
                Напоминание о демо
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/70">
                Перед отправкой убедись, что видеозапись доступна для просмотра. Требования —
                демонстрационные, реальные условия добавим позднее.
              </p>
              <ul className="mt-5 flex flex-col gap-2.5">
                {demoRequirements.slice(0, 4).map((req) => (
                  <li key={req} className="flex items-start gap-2.5 text-sm text-ink/75">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sea-400" aria-hidden="true" />
                    {req}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 rounded-2xl border border-sea/15 bg-sea/5 p-6">
              <p className="text-sm leading-relaxed text-ink/70">
                Есть вопросы по отбору? Смотри раздел{' '}
                <Link to="/apply" className="font-semibold text-sea underline underline-offset-4 hover:text-accent">
                  «Подача демо»
                </Link>{' '}
                и{' '}
                <Link to="/charter" className="font-semibold text-sea underline underline-offset-4 hover:text-accent">
                  устав клана
                </Link>
                .
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
