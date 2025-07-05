import dayjs from 'dayjs';

/**
 * 格式化时间戳为日期字符串
 * @param timestamp Unix时间戳（秒）
 * @returns 格式化的日期字符串 (YYYY-MM-DD)
 */
export function formatDate(timestamp: number): string {
    return dayjs.unix(timestamp).format('YYYY-MM-DD');
}

/**
 * 格式化毫秒时间戳为日期时间字符串
 * @param timestampMills 毫秒时间戳
 * @returns 格式化的日期时间字符串 (YYYY-MM-DD HH:mm:ss)
 */
export function formatTime(timestampMills: number): string {
    return dayjs(timestampMills).format('YYYY-MM-DD HH:mm:ss');
}

/**
 * 格式化毫秒时间戳为简短时间字符串（只显示时:分）
 * @param timestampMills 毫秒时间戳
 * @returns 格式化的时间字符串 (HH:mm)
 */
export function formatTimeShort(timestampMills: number): string {
    return dayjs(timestampMills).format('HH:mm');
}

/**
 * 生成UUID字符串
 * @returns UUID字符串
 */
export function createUUID(): string {
    let dt: number = new Date().getTime();
    const uuid: string = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
        /[xy]/g,
        function (c: string): string {
            const r: number = (dt + Math.random() * 16) % 16 | 0;
            dt = Math.floor(dt / 16);
            return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
        }
    );
    return uuid;
}
