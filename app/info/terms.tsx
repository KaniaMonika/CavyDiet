import InfoPage from '../../components/InfoPage';
import { translations } from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function TermsScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];

  return (
    <InfoPage
      title={text.termsTitle}
      icon="document-text-outline"
      content={text.termsContent}
    />
  );
}
