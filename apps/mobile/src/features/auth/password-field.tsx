import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, TextField, type TextFieldProps } from '@/components/ui';

/** Şifre kutusu: sağdaki göz simgesiyle şifre gösterilip gizlenir */
export function PasswordField(props: Omit<TextFieldProps, 'secureTextEntry' | 'trailing'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!visible}
      trailing={
        <IconButton
          icon={visible ? EyeOff : Eye}
          tone="plain"
          label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
          onPress={() => setVisible((v) => !v)}
        />
      }
    />
  );
}
