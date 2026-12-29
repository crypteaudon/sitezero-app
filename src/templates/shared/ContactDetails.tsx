import type { SiteModel } from "./model";
import { ClockIcon, PhoneIcon, PinIcon } from "./icons";

/** Phone, address and hours as a definition list. Templates pass their own classes. */
export function ContactDetails({
  m,
  className = "space-y-5",
  termClass = "font-semibold",
  iconClass = "mt-0.5 shrink-0",
}: {
  m: SiteModel;
  className?: string;
  termClass?: string;
  iconClass?: string;
}) {
  return (
    <dl className={className}>
      {m.telHref && (
        <div className="flex gap-3">
          <PhoneIcon className={iconClass} />
          <div>
            <dt className={termClass}>Phone</dt>
            <dd>
              <a href={m.telHref} className="underline underline-offset-2">
                {m.phone}
              </a>
            </dd>
          </div>
        </div>
      )}
      {m.address && (
        <div className="flex gap-3">
          <PinIcon className={iconClass} />
          <div>
            <dt className={termClass}>Address</dt>
            <dd>{m.address}</dd>
          </div>
        </div>
      )}
      {m.hours.length > 0 && (
        <div className="flex gap-3">
          <ClockIcon className={iconClass} />
          <div>
            <dt className={termClass}>Hours</dt>
            <dd>
              {m.open24h ? (
                "Open 24 hours, every day"
              ) : (
                <table className="mt-1 text-sm">
                  <tbody>
                    {m.hours.map((h) => (
                      <tr key={h.day}>
                        <td className="pr-4 align-top">{h.day}</td>
                        <td>{h.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </dd>
          </div>
        </div>
      )}
    </dl>
  );
}

export function Faqs({ m, itemClass, questionClass, answerClass }: {
  m: SiteModel;
  itemClass: string;
  questionClass: string;
  answerClass: string;
}) {
  return (
    <div>
      {m.faqs.map((f, i) => (
        <details key={`${i}-${f.q}`} className={itemClass} data-reveal="fade">
          <summary className={`cursor-pointer list-none ${questionClass}`}>{f.q}</summary>
          <p className={answerClass}>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
