import InfoPage from '../../components/InfoPage';
import { translations } from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function HelpScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];

  return (
    <InfoPage
      title={text.helpTitle}
      icon="help-circle-outline"
      content={text.helpContent}
    />
  );
}
