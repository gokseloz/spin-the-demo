import { useMemo, useEffect, useCallback, useState } from "react";
import {
  AppBar,
  Box,
  Button,
  Container,
  CssBaseline,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import Wheel from "./components/Wheel";
import RosterPanel from "./components/RosterPanel";
import HistoryList from "./components/HistoryList";
import LoginScreen from "./components/LoginScreen";
import { useStore } from "./hooks/useStore";
import { useAuth } from "./hooks/useAuth";
import { getEligible } from "./lib/pickWinner";
import { playWinSound } from "./lib/sound";
import { isSupabaseConfigured } from "./lib/supabase";
import { isDemoUrl, setDemoUrl } from "./lib/demo";
import { buildTheme } from "./theme";
import type { Participant } from "./types";

export default function App() {
  const [demo, setDemo] = useState(isDemoUrl);

  function changeDemo(on: boolean) {
    setDemoUrl(on);
    setDemo(on);
  }

  // `key` remounts the app so the local store reloads with the right data.
  return (
    <SpinApp
      key={demo ? "demo" : "team"}
      demo={demo}
      onTryDemo={() => changeDemo(true)}
      onExitDemo={() => changeDemo(false)}
    />
  );
}

type SpinAppProps = {
  demo: boolean;
  onTryDemo: () => void;
  onExitDemo: () => void;
};

function SpinApp({ demo, onTryDemo, onExitDemo }: SpinAppProps) {
  const { session, loading: authLoading, signIn, signOut } = useAuth();
  const [wheelResetKey, setWheelResetKey] = useState(0);
  const authed = Boolean(session) || !isSupabaseConfigured;
  const store = useStore(authed, demo);

  const theme = useMemo(
    () => buildTheme(store.settings.themeMode),
    [store.settings.themeMode],
  );

  const eligible = useMemo(
    () =>
      getEligible(store.participants),
    [store.participants],
  );

  const handleWinner = useCallback(
    (winner: Participant) => {
      store.recordSpin(winner);
      if (store.settings.soundEnabled) playWinSound();
    },
    [store],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code !== "Space") return;
      const el = document.activeElement as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable ||
          el.tagName === "BUTTON")
      ) {
        return;
      }
      e.preventDefault();
      const btn = document.querySelector<HTMLButtonElement>(
        "button[data-spin-button]",
      );
      btn?.click();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (isSupabaseConfigured && authLoading && !demo) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography color="text.secondary">Loading…</Typography>
        </Box>
      </ThemeProvider>
    );
  }

  if (isSupabaseConfigured && !session && !demo) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <LoginScreen onSignIn={signIn} onTryDemo={onTryDemo} />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" color="transparent" elevation={0}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            🎡 Spin the Demo
          </Typography>
          {demo ? (
            <Typography variant="caption" color="text.secondary" sx={{ mr: 2 }}>
              demo mode · data stays in your browser
            </Typography>
          ) : (
            !isSupabaseConfigured && (
              <Typography variant="caption" color="text.secondary" sx={{ mr: 2 }}>
                local mode
              </Typography>
            )
          )}
          <IconButton
            onClick={() =>
              store.updateSettings({
                themeMode:
                  store.settings.themeMode === "dark" ? "light" : "dark",
              })
            }
            color="inherit"
            aria-label="Toggle theme"
          >
            {store.settings.themeMode === "dark" ? (
              <LightModeIcon />
            ) : (
              <DarkModeIcon />
            )}
          </IconButton>
          {demo ? (
            <Button color="inherit" onClick={onExitDemo} size="small">
              Exit demo
            </Button>
          ) : (
            isSupabaseConfigured &&
            session && (
              <Button color="inherit" onClick={signOut} size="small">
                Sign out
              </Button>
            )
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            gap: 4,
            alignItems: "flex-start",
          }}
        >
          <Box sx={{ flex: "0 0 auto" }}>
            <Wheel
              key={wheelResetKey}
              participants={eligible}
              onWinner={handleWinner}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", textAlign: "center", mt: 1 }}
            >
              Press <kbd>Space</kbd> to spin
            </Typography>
          </Box>

          <Stack spacing={3} sx={{ flex: 1, width: "100%", maxWidth: 480 }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Settings
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "row",
                  gap: 2,
                  alignItems: "center",
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={store.settings.soundEnabled}
                      onChange={(e) =>
                        store.updateSettings({ soundEnabled: e.target.checked })
                      }
                    />
                  }
                  label="Sound"
                />
              </Box>
              <Divider sx={{ my: 2 }} />
              <Button
                variant="outlined"
                color="warning"
                size="small"
                onClick={async () => {
                  if (
                    confirm(
                      "Reset round? This restores the team and clears spin history.",
                    )
                  ) {
                    await store.resetRound();
                    setWheelResetKey((key) => key + 1);
                  }
                }}
              >
                🔁 Reset round
              </Button>
            </Paper>

            <Paper sx={{ p: 2 }}>
              <RosterPanel
                participants={store.participants}
                onAdd={store.addParticipant}
                onUpdate={store.updateParticipant}
                onDelete={store.deleteParticipant}
                onSetActive={store.setActive}
              />
            </Paper>

            <Paper sx={{ p: 2 }}>
              <HistoryList
                spins={store.spins}
                onDelete={store.deleteSpin}
                onClear={store.clearHistory}
              />
              {store.resetAll && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    onClick={() => {
                      if (confirm("Reset everything to defaults?"))
                        store.resetAll?.();
                    }}
                    sx={{ cursor: "pointer", textDecoration: "underline" }}
                  >
                    Reset all data
                  </Typography>
                </>
              )}
            </Paper>
          </Stack>
        </Box>
      </Container>
    </ThemeProvider>
  );
}
