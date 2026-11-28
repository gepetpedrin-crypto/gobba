#!/usr/bin/env python3
"""Apply the Gobba SSO consumer to the pinned Arcturus checkout."""
from pathlib import Path
import subprocess

root = Path(".runtime/nitro-docker/emulator/arcturus")
relative = "src/main/java/com/eu/habbo/habbohotel/users/HabboManager.java"
path = root / relative
original = subprocess.check_output(["git", "-C", str(root), "show", "HEAD:" + relative], text=True)
start = original.index("    public Habbo loadHabbo(String sso) {")
end = original.index("    public HabboInfo getHabboInfo(int id)", start)
if "SELECT id FROM users WHERE auth_ticket = ? LIMIT 1" not in original[start:end]:
    raise SystemExit("Unexpected upstream SSO implementation; refusing patch.")
method = """    // Gobba: consume the hashed, expiring portal ticket before loading any player.
    private final java.util.Map<Integer, String> gobbaSessionOwners = new java.util.HashMap<>();
    private final java.util.Map<Integer, Long> gobbaPending = new java.util.HashMap<>();

    private final java.util.concurrent.ScheduledExecutorService gobbaSessionMonitor =
            java.util.concurrent.Executors.newSingleThreadScheduledExecutor(task -> {
                Thread thread = new Thread(task, "gobba-session-monitor");
                thread.setDaemon(true);
                return thread;
            });
    private boolean gobbaMonitorStarted = false;

    private synchronized void gobbaStartMonitor() {
        if (gobbaMonitorStarted) return;
        gobbaMonitorStarted = true;
        gobbaSessionMonitor.scheduleWithFixedDelay(() -> {
            try {
                gobbaCheckSessions();
            } catch (Exception e) {
                LOGGER.error("Gobba session monitor failed", e);
            }
        }, 3, 3, java.util.concurrent.TimeUnit.SECONDS);
    }

    private void gobbaCheckSessions() throws SQLException {
        java.util.Map<Integer, String> snapshot;
        synchronized (this) {
            snapshot = new java.util.HashMap<>(gobbaSessionOwners);
        }
        // Validate only the tracked session hashes, in bounded batches.
        java.util.List<java.util.Map.Entry<Integer, String>> entries = new java.util.ArrayList<>(snapshot.entrySet());
        java.util.Map<Integer, String> validOwners = new java.util.HashMap<>();
        if (!entries.isEmpty()) {
            try (Connection connection = Emulator.getDatabase().getDataSource().getConnection()) {
                for (int offset = 0; offset < entries.size(); offset += 500) {
                    int end = Math.min(offset + 500, entries.size());
                    String placeholders = String.join(",", java.util.Collections.nCopies(end - offset, "UNHEX(?)"));
                    try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT user_id, HEX(token_hash) AS session_owner FROM gobba_sessions WHERE expires_at > UTC_TIMESTAMP() AND token_hash IN (" + placeholders + ")")) {
                        for (int i = offset; i < end; i++) statement.setString(i - offset + 1, entries.get(i).getValue());
                        try (ResultSet result = statement.executeQuery()) {
                            while (result.next()) {
                                int id = result.getInt("user_id");
                                String owner = result.getString("session_owner");
                                if (owner.equals(snapshot.get(id))) validOwners.put(id, owner);
                            }
                        }
                    }
                }
            }
        }
        // Do not disconnect anyone if a batch query fails: the exception skips this phase.
        for (java.util.Map.Entry<Integer, String> entry : entries) {
            int id = entry.getKey();
            String owner = entry.getValue();
            boolean valid = owner.equals(validOwners.get(id));
            synchronized (this) {
                if (!owner.equals(gobbaSessionOwners.get(id))) continue;
                Habbo current = this.cloneCheck(id);
                if (current == null) {
                    if (gobbaPending.getOrDefault(id, 0L) <= System.currentTimeMillis()) {
                        gobbaSessionOwners.remove(id);
                        gobbaPending.remove(id);
                    }
                } else if (!valid) {
                    Emulator.getGameServer().getGameClientManager().disposeClient(current.getClient());
                    gobbaSessionOwners.remove(id);
                    gobbaPending.remove(id);
                }
            }
        }
    }

    public synchronized Habbo loadHabbo(String sso) {
        if (sso == null || !sso.matches("[a-f0-9]{64}")) return null;
        int userId = 0;
        String sessionOwner = null;
        try (Connection connection = Emulator.getDatabase().getDataSource().getConnection()) {
            connection.setAutoCommit(false);
            try {
                try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT t.user_id, HEX(t.session_hash) AS session_owner FROM gobba_ticket_leases t JOIN gobba_sessions s ON s.token_hash = t.session_hash AND s.user_id = t.user_id WHERE t.ticket_hash = UNHEX(SHA2(?,256)) AND t.expires_at > UTC_TIMESTAMP() AND s.expires_at > UTC_TIMESTAMP() FOR UPDATE")) {
                    statement.setString(1, sso);
                    try (ResultSet rows = statement.executeQuery()) {
                        if (rows.next()) { userId = rows.getInt("user_id"); sessionOwner = rows.getString("session_owner"); }
                    }
                }
                if (userId == 0) {
                    connection.rollback();
                    return null;
                }
                try (PreparedStatement statement = connection.prepareStatement(
                        "DELETE FROM gobba_ticket_leases WHERE user_id = ? AND ticket_hash = UNHEX(SHA2(?,256)) AND expires_at > UTC_TIMESTAMP()")) {
                    statement.setInt(1, userId);
                    statement.setString(2, sso);
                    if (statement.executeUpdate() != 1) {
                        connection.rollback();
                        return null;
                    }
                }
                connection.commit();
            } catch (SQLException e) {
                connection.rollback();
                throw e;
            } finally {
                connection.setAutoCommit(true);
            }
        } catch (SQLException e) {
            LOGGER.error("Gobba SSO consumption failed", e);
            return null;
        }

        ModToolBan ban = Emulator.getGameEnvironment().getModToolManager().checkForBan(userId);
        if (ban != null) return null;
        Habbo existing = this.cloneCheck(userId);
        String owner = gobbaSessionOwners.get(userId);
        boolean pending = gobbaPending.getOrDefault(userId, 0L) > System.currentTimeMillis();
        if ((existing != null || pending) && !sessionOwner.equals(owner)) {
            if (existing != null) existing.alert("Outra sessão tentou acessar sua conta. Sua conexão foi preservada.");
            try (Connection connection = Emulator.getDatabase().getDataSource().getConnection();
                 PreparedStatement event = connection.prepareStatement("INSERT INTO gobba_access_events(user_id,event_type) VALUES(?, 'concurrent_login_blocked')")) {
                event.setInt(1, userId);
                event.executeUpdate();
            } catch (SQLException e) {
                LOGGER.error("Gobba access event failed", e);
            }
            return null;
        }
        if (existing != null) {
            Emulator.getGameServer().getGameClientManager().disposeClient(existing.getClient());
        }
        try (Connection connection = Emulator.getDatabase().getDataSource().getConnection();
             PreparedStatement statement = connection.prepareStatement("SELECT * FROM users WHERE id = ? LIMIT 1")) {
            statement.setInt(1, userId);
            try (ResultSet set = statement.executeQuery()) {
                if (!set.next()) return null;
                Habbo habbo = new Habbo(set);
                if (habbo.getHabboInfo().firstVisit) {
                    Emulator.getPluginManager().fireEvent(new UserRegisteredEvent(habbo));
                }
                gobbaSessionOwners.put(userId, sessionOwner);
                gobbaPending.put(userId, System.currentTimeMillis() + 15000L);
                gobbaStartMonitor();
                return habbo;
            }
        } catch (Exception e) {
            LOGGER.error("Gobba player loading failed", e);
            return null;
        }
    }

"""
patched = original[:start] + method + original[end:]
# Accept only the exact previous managed patch, never arbitrary local changes.
import ast
previous_script = subprocess.check_output(["git", "show", "82dc00e9623c29f05b4b781ec321c16820bc461e:scripts/patch-emulator-sso.py"], text=True)
previous_method = next(ast.literal_eval(node.value) for node in ast.parse(previous_script).body if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "method" for t in node.targets))
previous = original[:start] + previous_method + original[end:]
prior_script = subprocess.check_output(["git", "show", "abfdc7f6f7da2746bdd726defd0dd9858b74c1a5:scripts/patch-emulator-sso.py"], text=True)
prior_method = next(ast.literal_eval(node.value) for node in ast.parse(prior_script).body if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "method" for t in node.targets))
prior = original[:start] + prior_method + original[end:]
monitor_script = subprocess.check_output(["git", "show", "aef79c0caea3fc1a8632bace267c10fe474cbc27:scripts/patch-emulator-sso.py"], text=True)
monitor_method = next(ast.literal_eval(node.value) for node in ast.parse(monitor_script).body if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "method" for t in node.targets))
monitor_previous = original[:start] + monitor_method + original[end:]
if path.read_text() not in (original, previous, prior, monitor_previous, patched):
    raise SystemExit("Local HabboManager changes detected; refusing overwrite.")
path.write_text(patched)
print("Gobba SSO consumer patched.")
