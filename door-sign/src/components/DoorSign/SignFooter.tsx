import styles from './DoorSign.module.css';

export interface SignFooterProps {
  qrSrc: string;
  roomName: string;
}

/** Подвал: QR-код со ссылкой на полное расписание аудитории. */
export function SignFooter({ qrSrc, roomName }: SignFooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.qr}>
        <img
          className={styles.qrImg}
          src={qrSrc}
          alt={`QR-код: расписание аудитории ${roomName}`}
          width={995}
          height={962}
        />
        <div className={styles.qrText}>
          <span className={styles.qrTitle}>Расписание аудитории</span>
          <span className={styles.qrSub}>Наведите камеру телефона, чтобы открыть</span>
        </div>
      </div>
    </footer>
  );
}
