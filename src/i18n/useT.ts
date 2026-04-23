import { messages, defaultLocale, type MessageKey } from './messages'

export function useT() {
  return (key: MessageKey) => messages[defaultLocale][key]
}
