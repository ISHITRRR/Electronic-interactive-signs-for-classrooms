/**
 * Какую аудиторию показывает табличка.
 *
 * Аудитория задаётся в адресе страницы: table.red.tpu.ru/?room=313.
 * Тогда один собранный фронт обслуживает все таблички, и для новой
 * двери не нужно пересобирать проект — достаточно открыть нужный адрес.
 *
 * Порядок:
 *   1. ?room= в адресе;
 *   2. VITE_ROOM_ID из .env (запасной вариант для локальной разработки
 *      и для уже настроенного сервера);
 *   3. ничего — табличка показывает «Нет данных».
 *
 * Значение — id аудитории в базе, а не номер на двери: «313» может
 * быть в разных корпусах.
 */

/** Цифры, латиница, дефис, подчёркивание; не длиннее 32 символов. */
const ROOM_ID_PATTERN = /^[0-9A-Za-z_-]{1,32}$/;

export function isValidRoomId(value: string): boolean {
  return ROOM_ID_PATTERN.test(value);
}

/**
 * id аудитории из адреса страницы или из настроек.
 * null — аудитория не указана или указана с ошибкой.
 *
 * Если ?room= есть, но неправильный, запасной VITE_ROOM_ID не используется:
 * иначе табличка с опечаткой в адресе молча показала бы чужую аудиторию.
 */
export function resolveRoomId(search: string, fallback?: string): string | null {
  const params = new URLSearchParams(search);
  if (params.has('room')) {
    const fromUrl = (params.get('room') ?? '').trim();
    return isValidRoomId(fromUrl) ? fromUrl : null;
  }
  const fromEnv = fallback?.trim() ?? '';
  return isValidRoomId(fromEnv) ? fromEnv : null;
}
