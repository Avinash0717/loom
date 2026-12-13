
import AuthHandler from "./components/auth/AuthHandler";
import { ThemeProvider } from "./ThemeContext";

function App() {
    return (
        <ThemeProvider>
            <AuthHandler />
        </ThemeProvider>
    );
}

export default App;
