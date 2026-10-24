import React from 'react';

import { config } from '@gluestack-ui/config';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import {
  getCrashlytics,
  setAttribute,
} from '@react-native-firebase/crashlytics';
import {
  DarkTheme as NavigationDarkTheme,
  Theme,
} from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { default as Config } from 'react-native-config';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  MD3DarkTheme as PaperDarkTheme,
  Provider as PaperProvider,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { QueryClientWrap } from './api/QueryClientWrap';
import LanguagesProvider from './i18n/LanguagesProvider';
import Routes from './routes/Routes';
import { NotificationWrap } from './services';
import EventProvider from './services/events/EventProvider';
import { colors } from './styles';

// @ts-expect-error ignore
globalThis.RNFB_SILENCE_MODULAR_DEPRECATION_WARNINGS = true;

setAttribute(getCrashlytics(), 'environment', Config.APP_ENV ?? 'unknown');

const CombinedDarkTheme: Theme = {
  ...NavigationDarkTheme,
  ...PaperDarkTheme,
  colors: {
    ...NavigationDarkTheme.colors,
    ...PaperDarkTheme.colors,
    primary: colors.accent.color,
  },
  fonts: {
    ...NavigationDarkTheme.fonts,
    ...PaperDarkTheme.fonts,
  },
};

function Main() {
  return (
    <QueryClientWrap>
      <StatusBar
        backgroundColor="#1C1C1E"
        barStyle="light-content"
        translucent={false}
      />
      <NotificationWrap>
        <PaperProvider
          settings={{
            icon: props => <Icon {...props} />,
          }}
          theme={CombinedDarkTheme}>
          <GluestackUIProvider colorMode="dark" config={config}>
            <LanguagesProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <EventProvider>
                  <Routes theme={CombinedDarkTheme} />
                </EventProvider>
              </GestureHandlerRootView>
            </LanguagesProvider>
          </GluestackUIProvider>
        </PaperProvider>
      </NotificationWrap>
    </QueryClientWrap>
  );
}

const App = Main;

export default App;
