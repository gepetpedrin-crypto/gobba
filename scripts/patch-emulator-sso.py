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
    public Habbo loadHabbo(String sso) {
        if (sso == null || !sso.matches("[a-f0-9]{64}")) return null;
        int userId = 0;
        try (Connection connection = Emulator.getDatabase().getDataSource().getConnection()) {
            connection.setAutoCommit(false);
            try {
                try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT user_id FROM gobba_ticket_leases WHERE ticket_hash = UNHEX(SHA2(?,256)) AND expires_at > UTC_TIMESTAMP() FOR UPDATE")) {
                    statement.setString(1, sso);
                    try (ResultSet rows = statement.executeQuery()) {
                        if (rows.next()) userId = rows.getInt("user_id");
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
        if (existing != null) {
            existing.alert(Emulator.getTexts().getValue("loggedin.elsewhere"));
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
                return habbo;
            }
        } catch (Exception e) {
            LOGGER.error("Gobba player loading failed", e);
            return null;
        }
    }

"""
patched = original[:start] + method + original[end:]
if path.read_text() not in (original, patched):
    raise SystemExit("Local HabboManager changes detected; refusing overwrite.")
path.write_text(patched)
print("Gobba SSO consumer patched.")
