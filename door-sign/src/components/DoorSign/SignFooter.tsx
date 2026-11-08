import { QRCodeSVG } from 'qrcode.react';
import styles from './DoorSign.module.css';

export interface SignFooterProps {
  roomName: string;
  /**
   * Ссылка на расписание аудитории. Есть — QR генерируется из неё.
   * Нет — показывается картинка из макета (qrSrc), как раньше.
   */
  scheduleUrl?: string;
  /** Картинка-заглушка, пока ссылки нет. */
  qrSrc: string;
}

/** Подвал: QR-код со ссылкой на расписание аудитории. */
export function SignFooter({ roomName, scheduleUrl, qrSrc }: SignFooterProps) {
  const alt = `QR-код: расписание аудитории ${roomName}`;

  return (
    <footer className={styles.footer}>
      <div className={styles.qr}>
        {scheduleUrl ? (
          <QRCodeSVG
            className={styles.qrImg}
            value={scheduleUrl}
            // M — восстанавливает до 15% повреждений: наклейка, блик на экране.
            level="M"
            // Белое поле вокруг кода обязательно, иначе телефон его не распознает.
            marginSize={2}
            size={256}
            title={alt}
            role="img"
            aria-label={alt}
            data-url={scheduleUrl}
          />
        ) : (
          <img className={styles.qrImg} src={qrSrc} alt={alt} width={995} height={962} />
        )}
        <div className={styles.qrText}>
          <span className={styles.qrTitle}>Расписание аудитории</span>
          <span className={styles.qrSub}>Наведите камеру телефона, чтобы открыть</span>
        </div>
      </div>
    </footer>
  );
}
