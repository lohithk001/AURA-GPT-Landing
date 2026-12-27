import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, ArrowRight, Check, Info, Loader2 } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { MOTION } from '../animations/motionConfig';
import {
  submitNotificationSignup,
  validateEmail,
} from '../services/subscription';

type FormStatus = 'idle' | 'submitting' | 'subscribed' | 'unconfigured' | 'error';

export function Newsletter() {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const statusId = useId();

  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<FormStatus>('idle');
  const [feedback, setFeedback] = useState<string>('');
  const [touched, setTouched] = useState(false);

  const hasFieldError = status === 'error' && touched;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;
    setEmail(nextValue);

    // Clear error feedback immediately once user begins correcting it
    if (status === 'error' || status === 'unconfigured') {
      if (status === 'error') {
        const err = validateEmail(nextValue);
        if (!err) {
          setStatus('idle');
          setFeedback('');
        }
      } else {
        setStatus('idle');
        setFeedback('');
      }
    }
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (!value.trim()) return;
    setTouched(true);
    const err = validateEmail(value);
    if (err) {
      setStatus('error');
      setFeedback(err);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);

    const validationError = validateEmail(email);
    if (validationError) {
      setStatus('error');
      setFeedback(validationError);
      inputRef.current?.focus();
      return;
    }

    setStatus('submitting');
    setFeedback('');

    const result = await submitNotificationSignup(email);

    if (result.status === 'subscribed') {
      setStatus('subscribed');
      setFeedback(result.message);
      setEmail('');
      setTouched(false);
    } else if (result.status === 'unconfigured') {
      setStatus('unconfigured');
      setFeedback(result.message);
    } else {
      setStatus('error');
      setFeedback(result.message);
      inputRef.current?.focus();
    }
  };

  // Only include errorId in aria-describedby while the error is visibly shown
  const describedBy = hasFieldError ? `${hintId} ${errorId}` : hintId;

  return (
    <section
      id="notify"
      aria-labelledby="notify-heading"
      className="relative flex w-full flex-col items-center justify-center bg-[#050505] px-6 pt-12 pb-28 md:px-12 md:pt-16 md:pb-36"
    >
      <div className="mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <h2
          id="notify-heading"
          className="font-display text-[clamp(1.65rem,4vw,2.75rem)] font-normal leading-[1.06] tracking-[-0.025em] text-white uppercase"
        >
          {SITE_CONFIG.newsletterHeading}
        </h2>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-10 md:mt-12 w-full"
          aria-describedby={statusId}
        >
          {/* Hint placed above input so mobile keyboards/autofill never cover it */}
          <div className="mb-3 flex items-baseline justify-between gap-4 text-left">
            <label
              htmlFor={inputId}
              className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#8A8A8A]"
            >
              Email Address
            </label>
            <span
              id={hintId}
              className="font-mono text-[10px] tracking-[0.1em] text-[#7A7A7A]"
            >
              you@domain.com
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-stretch gap-5 sm:gap-0">
            <input
              ref={inputRef}
              id={inputId}
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              placeholder="name@example.com"
              value={email}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={status === 'submitting' || status === 'subscribed'}
              aria-invalid={hasFieldError ? 'true' : 'false'}
              aria-describedby={describedBy}
              className="aura-input w-full flex-1 bg-transparent py-3.5 pr-4 text-sm md:text-[15px] text-white placeholder:text-[#666666] rounded-none disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={status === 'submitting' || status === 'subscribed'}
              className="group inline-flex h-[48px] sm:h-auto shrink-0 items-center justify-center gap-2.5 border border-white/80 bg-white px-7 font-mono text-[11px] font-medium tracking-[0.24em] uppercase text-[#050505] transition-colors duration-300 hover:bg-[#050505] hover:text-white focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {status === 'submitting' ? (
                <>
                  <Loader2
                    className="h-3.5 w-3.5 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sending</span>
                </>
              ) : status === 'subscribed' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Confirmed</span>
                </>
              ) : (
                <>
                  <span>Notify Me</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </div>

          {/* Inline field validation error — visible only when active */}
          <AnimatePresence mode="wait">
            {hasFieldError && (
              <motion.p
                key="field-error"
                id={errorId}
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: MOTION.easeEditorial }}
                className="mt-4 flex items-center justify-start gap-2 text-left font-sans text-xs text-white"
              >
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0 text-white"
                  aria-hidden="true"
                />
                <span>{feedback}</span>
              </motion.p>
            )}
          </AnimatePresence>

          {/* Polite live region for async success / unconfigured state */}
          <div id={statusId} aria-live="polite" className="min-h-[2.75rem] mt-4">
            <AnimatePresence mode="wait">
              {status === 'subscribed' && (
                <motion.p
                  key="success"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: MOTION.easeEditorial }}
                  className="flex items-center justify-center gap-2 font-sans text-xs md:text-[13px] text-[#E5E5E5]"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />
                  <span>{feedback}</span>
                </motion.p>
              )}

              {status === 'unconfigured' && (
                <motion.p
                  key="unconfigured"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: MOTION.easeEditorial }}
                  className="flex items-start justify-center gap-2 text-left sm:text-center font-sans text-xs leading-relaxed text-[#B5B5B5]"
                >
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#D4D4D4]" aria-hidden="true" />
                  <span>{feedback}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>
    </section>
  );
}
