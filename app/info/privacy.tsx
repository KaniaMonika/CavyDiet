import InfoPage from '../../components/InfoPage';
import { translations } from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function PrivacyScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];

  return (
    <InfoPage
      title={text.privacyTitle}
      icon="shield-checkmark-outline"
      content={text.privacyContent}
    />
  );
}
