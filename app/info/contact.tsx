import InfoPage from '../../components/InfoPage';
import { translations } from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function ContactScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];

  return (
    <InfoPage
      title={text.contactTitle}
      icon="mail-outline"
      content={text.contactContent}
    />
  );
}
