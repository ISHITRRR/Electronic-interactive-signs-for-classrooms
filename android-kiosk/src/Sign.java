package ru.tpu.doorsign;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.InputType;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import org.mozilla.geckoview.*;

public class Sign extends Activity {
    private static final String BASE_PAGE = "http://table.red.tpu.ru/?room=";
    private static GeckoRuntime runtime;
    private SharedPreferences settings;
    private GeckoSession session;
    private long retryPinAt;
    private boolean servicing;
    private String page() { return BASE_PAGE + settings.getString("room", "408"); }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        settings = getSharedPreferences("sign", MODE_PRIVATE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout root = new FrameLayout(this);
        GeckoView web = new GeckoView(this);
        root.addView(web);
        View guard = new View(this);
        guard.setOnClickListener(v -> {});
        guard.setOnLongClickListener(v -> { pinDialog(); return true; });
        root.addView(guard, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        if (runtime == null) runtime = GeckoRuntime.create(getApplicationContext(),
            new GeckoRuntimeSettings.Builder()
                .allowInsecureConnections(GeckoRuntimeSettings.ALLOW_ALL).build());
        session = new GeckoSession();
        session.setNavigationDelegate(new GeckoSession.NavigationDelegate() {
            @Override public GeckoResult<AllowOrDeny> onLoadRequest(GeckoSession source, LoadRequest request) {
                boolean allowed = page().equals(request.uri) || page().replace("http://", "https://").equals(request.uri);
                android.util.Log.i("TpuSign", "Navigation: " + request.uri + " allowed=" + allowed);
                return GeckoResult.fromValue(allowed ? AllowOrDeny.ALLOW : AllowOrDeny.DENY);
            }

            @Override public GeckoResult<GeckoSession> onNewSession(GeckoSession source, String uri) {
                return GeckoResult.fromValue(null);
            }
        });
        session.setProgressDelegate(new GeckoSession.ProgressDelegate() {
            @Override public void onPageStop(GeckoSession source, boolean success) {
                android.util.Log.i("TpuSign", "Page loaded: " + success);
                if (!success) web.postDelayed(() -> { if (!isDestroyed()) source.loadUri(page()); }, 15000);
            }
        });
        session.open(runtime);
        web.setSession(session);
        session.loadUri(page());
        if (!settings.contains("pin")) pinDialog();
    }

    @Override protected void onResume() {
        super.onResume();
        if (settings.contains("pin")) lock();
    }

    private void lock() {
        DevicePolicyManager policy = (DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE);
        if (servicing || !policy.isDeviceOwnerApp(getPackageName())) return;
        ComponentName admin = new ComponentName(this, Admin.class);
        IntentFilter home = new IntentFilter(Intent.ACTION_MAIN);
        home.addCategory(Intent.CATEGORY_HOME);
        home.addCategory(Intent.CATEGORY_DEFAULT);
        policy.addPersistentPreferredActivity(admin, home, new ComponentName(this, Sign.class));
        policy.setLockTaskPackages(admin, new String[]{getPackageName()});
        startLockTask();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onBackPressed() {}

    @Override protected void onDestroy() {
        if (session != null) session.close();
        super.onDestroy();
    }

    private void maintenance() {
        new AlertDialog.Builder(this).setTitle("Обслуживание таблички")
            .setItems(new String[]{"Сменить аудиторию", "Обновить расписание", "Открыть настройки Android"}, (dialog, selection) -> {
                if (selection == 0) { editRoom(); return; }
                if (selection == 1) { session.loadUri(page()); return; }
                DevicePolicyManager policy = (DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE);
                servicing = true;
                if (policy.isDeviceOwnerApp(getPackageName())) {
                    stopLockTask();
                }
                startActivityForResult(new Intent(android.provider.Settings.ACTION_SETTINGS), 1);
            }).setNegativeButton("Отмена", null).show();
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 1) {
            servicing = false;
            lock();
        }
    }

    private void editRoom() {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER);
        input.setText(settings.getString("room", "408"));
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("ID аудитории ТПУ")
            .setView(input).setNegativeButton("Отмена", null).setPositiveButton("Сохранить", null).create();
        dialog.setOnShowListener(ignored -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            String id = input.getText().toString().trim();
            if (!id.matches("[1-9][0-9]{0,8}")) { input.setError("Введите ID из справочника"); return; }
            settings.edit().putString("room", id).apply();
            session.loadUri(page());
            dialog.dismiss();
        }));
        dialog.show();
    }
    private void pinDialog() {
        boolean first = !settings.contains("pin");
        if (android.os.SystemClock.elapsedRealtime() < retryPinAt) return;
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        AlertDialog dialog = new AlertDialog.Builder(this)
            .setTitle(first ? "Задайте PIN администратора (4 цифры)" : "PIN администратора")
            .setView(input).setNegativeButton("Отмена", null).setPositiveButton("OK", null).create();
        dialog.setOnShowListener(ignored -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            String pin = input.getText().toString();
            if (!pin.matches("[0-9]{4}")) { input.setError("Введите 4 цифры"); return; }
            byte[] salt = new byte[16];
            if (first) new SecureRandom().nextBytes(salt);
            else salt = Base64.decode(settings.getString("salt", ""), Base64.DEFAULT);
            String hash = pinHash(pin, salt);
            if (first) {
                settings.edit().putString("salt", Base64.encodeToString(salt, Base64.NO_WRAP))
                    .putString("pin", hash).apply();
            } else if (!hash.equals(settings.getString("pin", ""))) {
                retryPinAt = android.os.SystemClock.elapsedRealtime() + 3000;
                dialog.dismiss();
                Toast.makeText(this, "Неверный PIN", Toast.LENGTH_SHORT).show();
                return;
            }
            dialog.dismiss();
            if (!first) maintenance(); else lock();
        }));
        dialog.show();
    }

    private static String pinHash(String pin, byte[] salt) {
        try {
            return Base64.encodeToString(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA1")
                .generateSecret(new PBEKeySpec(pin.toCharArray(), salt, 20000, 256)).getEncoded(), Base64.NO_WRAP);
        } catch (Exception error) { throw new IllegalStateException(error); }
    }

}
