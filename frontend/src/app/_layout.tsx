import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { AppThemeProvider } from '../contexts/ThemeProvider';
import { useTheme } from '../theme/theme';
function Routes(){const {colors}=useTheme();return <Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.bg}}}/>}
export default function RootLayout(){return <AppThemeProvider><AuthProvider><Routes/></AuthProvider></AppThemeProvider>}
