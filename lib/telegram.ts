/** Text from a visitor inside a Telegram message in HTML mode. Without this Telegram refuses a message with "<" in a name, and the enquiry is lost. */
export const telegramText = <T>(value: T) => (typeof value === 'string' ? value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : value);
