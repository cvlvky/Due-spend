#!/usr/bin/env python3
"""Adds the phone-only parts to the Android project that Capacitor generates:
home-screen widget, app-icon shortcuts, bank SMS reading, fingerprint unlock,
backup files in Downloads, share-to-app, back button, app icon and colours.
Usage: python3 native_setup.py <path to android project> [icon-512.png]"""
import os, re, sys

A = sys.argv[1] if len(sys.argv) > 1 else "build/android"
ICON = sys.argv[2] if len(sys.argv) > 2 else "icon-512.png"
MAIN = os.path.join(A, "app/src/main")
JAVA = os.path.join(MAIN, "java/com/personaldiary/app")
RES = os.path.join(MAIN, "res")
GREEN = "#0F6B5C"


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text.lstrip("\n"))


def edit(path, old, new, count=1):
    s = open(path, encoding="utf-8").read()
    if new.strip() and new.strip() in s:
        return  # already applied
    if old not in s:
        raise SystemExit("native_setup: could not find %r in %s" % (old[:60], path))
    open(path, "w", encoding="utf-8").write(s.replace(old, new, count))


# ---------------------------------------------------------------- Java
write(os.path.join(JAVA, "MainActivity.java"), r'''
package com.personaldiary.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static boolean isAuth(Intent i) {
        return i != null && i.getData() != null && "personaldiary".equals(i.getData().getScheme());
    }

    /** What the app was opened with (widget button, shortcut, shared text or file), as JSON. Read once by the page. */
    public static volatile String pending = "";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DueNativePlugin.class);
        super.onCreate(savedInstanceState);
        if (isAuth(getIntent())) DueNativePlugin.authReturn(getIntent().getData().toString());
        else capture(getIntent());
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                try {
                    WebView w = getBridge().getWebView();
                    w.evaluateJavascript("(window.__dsBack?window.__dsBack():false)", value -> {
                        if (!"true".equals(value)) moveTaskToBack(true);
                    });
                } catch (Exception e) {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent == null) return;
        if (isAuth(intent)) { DueNativePlugin.authReturn(intent.getData().toString()); return; }
        setIntent(intent);
        capture(intent);
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                final WebView w = getBridge().getWebView();
                w.post(() -> w.evaluateJavascript("window.__dsLaunch&&window.__dsLaunch()", null));
            }
        } catch (Exception ignored) {}
    }

    private void capture(Intent intent) {
        if (intent == null || intent.getBooleanExtra("ds_done", false)) return;
        try {
            JSONObject o = new JSONObject();
            String add = intent.getStringExtra("add");
            if (add != null) o.put("add", add);
            String pid = intent.getStringExtra("payid");
            if (pid != null) o.put("payid", pid);
            if (Intent.ACTION_SEND.equals(intent.getAction())) {
                CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
                if (text != null) o.put("text", text.toString());
                Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (uri != null) {
                    String file = readText(uri);
                    if (file != null) o.put("file", file);
                }
            }
            if (o.length() > 0) {
                pending = o.toString();
                intent.putExtra("ds_done", true);
            }
        } catch (Exception ignored) {}
    }

    private String readText(Uri uri) {
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > 40 * 1024 * 1024) return null;
                out.write(buf, 0, n);
            }
            return out.toString("UTF-8");
        } catch (Exception e) {
            return null;
        }
    }
}
''')

write(os.path.join(JAVA, "DueNativePlugin.java"), r'''
package com.personaldiary.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import android.media.RingtoneManager;
import com.getcapacitor.annotation.ActivityCallback;
import java.util.ArrayList;
import java.util.Collections;
import android.app.PendingIntent;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(
    name = "DueNative",
    permissions = { @Permission(alias = "sms", strings = { Manifest.permission.READ_SMS }), @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }), @Permission(alias = "calendar", strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR }) }
)
public class DueNativePlugin extends Plugin {

    /* Google Drive backup: sign-in screen result comes back here */
    private ActivityResultLauncher<IntentSenderRequest> authL;
    private PluginCall authCall;

    static volatile DueNativePlugin inst;

    /** Tells the open page that a payment was answered or found. */
    static void payEvent(String id, String act) {
        try {
            DueNativePlugin pl = inst;
            if (pl == null) return;
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("act", act);
            pl.notifyListeners("payAct", o);
        } catch (Exception ignored) {}
    }

    @Override
    protected void handleOnDestroy() {
        if (inst == this) inst = null;
        super.handleOnDestroy();
    }

    @PluginMethod
    public void payPop(PluginCall call) {
        SharedPreferences.Editor e = getContext().getSharedPreferences(DuePay.PREFS, Context.MODE_PRIVATE).edit();
        e.putBoolean("on", call.getBoolean("on", false));
        e.putBoolean("hide", call.getBoolean("hide", false));
        e.putBoolean("apps", call.getBoolean("apps", true));
        e.putString("ign", call.getString("ign", ""));
        e.putString("allow", call.getString("allow", ""));
        JSArray auto = call.getArray("auto");
        e.putString("auto", auto == null ? "[]" : auto.toString());
        e.apply();
        DueNotifListener.purge(getContext());
        call.resolve();
    }

    /** Banks and cards the app is sure about, from the person's own choices. */
    @PluginMethod
    public void payLearn(PluginCall call) {
        JSArray keys = call.getArray("keys");
        StringBuilder b = new StringBuilder();
        try {
            if (keys != null) for (int i = 0; i < keys.length(); i++) { String k = keys.getString(i); if (k != null && !k.contains(",")) { if (b.length() > 0) b.append(','); b.append(k); } }
        } catch (Exception e) {}
        getContext().getSharedPreferences(DuePay.PREFS, Context.MODE_PRIVATE).edit().putString("learn", b.toString()).apply();
        call.resolve();
    }

    /** Apps that showed an amount but are not read (names only). */
    @PluginMethod
    public void appsSkipped(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("items", new JSArray(DueNotifListener.getSkipped(getContext())));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Could not read the list");
        }
    }

    @PluginMethod
    public void payActs(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("items", new JSArray(DuePay.takeActs(getContext())));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Could not read the answers");
        }
    }

    @PluginMethod
    public void payTest(PluginCall call) {
        DuePay.test(getContext());
        call.resolve();
    }

    /** Payments answered inside the app: the question goes, and the same message is never asked about again. */
    @PluginMethod
    public void payDone(PluginCall call) {
        try {
            JSArray ids = call.getArray("ids");
            java.util.List<String> L = new java.util.ArrayList<>();
            for (int i = 0; ids != null && i < ids.length(); i++) L.add(ids.getString(i));
            DuePay.handled(getContext(), L);
        } catch (Exception ignored) {}
        call.resolve();
    }

    /** Emails the page has already read, so the hourly check doesn't ask about them again. */
    @PluginMethod
    public void mailSeen(PluginCall call) {
        try {
            SharedPreferences sp = getContext().getSharedPreferences(MailWorker.PREFS, Context.MODE_PRIVATE);
            org.json.JSONArray a = new org.json.JSONArray(sp.getString("seen", "[]"));
            java.util.Set<String> have = new java.util.HashSet<>();
            for (int i = 0; i < a.length(); i++) have.add(a.getString(i));
            JSArray ids = call.getArray("ids");
            for (int i = 0; ids != null && i < ids.length(); i++) { String x = ids.getString(i); if (!have.contains(x)) { a.put(x); have.add(x); } }
            org.json.JSONArray out = new org.json.JSONArray();
            for (int i = Math.max(0, a.length() - 300); i < a.length(); i++) out.put(a.get(i));
            sp.edit().putString("seen", out.toString()).apply();
        } catch (Exception ignored) {}
        call.resolve();
    }

    @Override
    public void load() {
        inst = this;
        DuePay.channels(getContext());
        try {
            authL = getActivity().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), r -> {
                PluginCall c = authCall;
                authCall = null;
                if (c == null) return;
                try {
                    AuthorizationResult a = Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(r.getData());
                    JSObject o = new JSObject();
                    o.put("token", a.getAccessToken());
                    o.put("email", "");
                    c.resolve(o);
                } catch (Exception e) {
                    c.reject("cancelled");
                }
            });
        } catch (Exception e) {
            authL = null;
        }
    }

    /* ---- Microsoft (Outlook) sign-in: open the browser, wait for personaldiary://auth?code=... ---- */
    private static PluginCall webCall;
    private static String authPending = "";

    public static void authReturn(String url) {
        PluginCall c = webCall;
        webCall = null;
        if (c != null) {
            JSObject o = new JSObject();
            o.put("url", url);
            c.resolve(o);
        } else {
            authPending = url;
        }
    }

    @PluginMethod
    public void webAuth(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://login.microsoftonline.com/")) { call.reject("Not allowed"); return; }
        if (webCall != null) webCall.reject("cancelled");
        authPending = "";
        webCall = call;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) {
            webCall = null;
            call.reject("No browser on this phone");
        }
    }

    /** A sign-in that finished while the app was closed. */
    @PluginMethod
    public void webAuthPending(PluginCall call) {
        JSObject o = new JSObject();
        o.put("url", authPending);
        authPending = "";
        call.resolve(o);
    }

    /** Form POST to the Microsoft token endpoint (done here because the browser page can't). */
    @PluginMethod
    public void msToken(PluginCall call) {
        final String body = call.getString("body", "");
        new Thread(() -> {
            java.net.HttpURLConnection c = null;
            try {
                c = (java.net.HttpURLConnection) new java.net.URL("https://login.microsoftonline.com/consumers/oauth2/v2.0/token").openConnection();
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setConnectTimeout(20000);
                c.setReadTimeout(20000);
                c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
                c.getOutputStream().write(body.getBytes("UTF-8"));
                int code = c.getResponseCode();
                java.io.InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                byte[] b = new byte[8192];
                int n;
                while (in != null && (n = in.read(b)) > 0) out.write(b, 0, n);
                JSObject o = new JSObject();
                o.put("status", code);
                o.put("body", out.toString("UTF-8"));
                call.resolve(o);
            } catch (Exception e) {
                call.reject("No connection to Microsoft");
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /* ---- read text from a receipt photo, on the phone (ML Kit) ---- */
    @PluginMethod
    public void ocr(PluginCall call) {
        try {
            byte[] b = android.util.Base64.decode(call.getString("data", ""), android.util.Base64.DEFAULT);
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o);
            int s = 1;
            while (Math.max(o.outWidth, o.outHeight) / s > 2400) s *= 2;
            o = new android.graphics.BitmapFactory.Options();
            o.inSampleSize = s;
            android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (bmp == null) { call.reject("Not a picture"); return; }
            com.google.mlkit.vision.common.InputImage img = com.google.mlkit.vision.common.InputImage.fromBitmap(bmp, 0);
            com.google.mlkit.vision.text.TextRecognition.getClient(com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS)
                .process(img)
                .addOnSuccessListener(t -> { JSObject r = new JSObject(); r.put("text", t.getText()); call.resolve(r); })
                .addOnFailureListener(e -> call.reject("Couldn't read the picture: " + e.getMessage()));
        } catch (Exception e) {
            call.reject("Couldn't read the picture");
        }
    }

    /** Text size for the whole app (100 = normal). */
    @PluginMethod
    public void textZoom(PluginCall call) {
        final int z = call.getInt("zoom", 100);
        getActivity().runOnUiThread(() -> {
            try { getBridge().getWebView().getSettings().setTextZoom(z); call.resolve(); }
            catch (Exception e) { call.reject("Couldn't change the text size"); }
        });
    }

    /* ---- password vault: the master password is kept behind the fingerprint (Android Keystore) ---- */
    private static final String VKEY = "pd_vault_key";

    private interface CipherDone { void run(javax.crypto.Cipher c) throws Exception; }

    private javax.crypto.SecretKey vaultKey(boolean create) throws Exception {
        java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(VKEY)) return (javax.crypto.SecretKey) ks.getKey(VKEY, null);
        if (!create) return null;
        javax.crypto.KeyGenerator kg = javax.crypto.KeyGenerator.getInstance(android.security.keystore.KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        android.security.keystore.KeyGenParameterSpec.Builder b = new android.security.keystore.KeyGenParameterSpec.Builder(VKEY,
            android.security.keystore.KeyProperties.PURPOSE_ENCRYPT | android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(android.security.keystore.KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(android.security.keystore.KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true);
        if (android.os.Build.VERSION.SDK_INT >= 24) b.setInvalidatedByBiometricEnrollment(true);
        kg.init(b.build());
        return kg.generateKey();
    }

    private void bioCipher(final PluginCall call, final javax.crypto.Cipher cipher, final String title, final CipherDone done) {
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt p = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                            try {
                                done.run(r.getCryptoObject().getCipher());
                            } catch (Exception e) {
                                call.reject("Couldn't use the fingerprint key");
                            }
                        }

                        @Override
                        public void onAuthenticationError(int code, CharSequence err) {
                            call.reject("cancelled: " + err);
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setNegativeButtonText("Use master password")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                    .build();
                p.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            } catch (Exception e) {
                call.reject("Fingerprint isn't available: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void vaultBioSet(final PluginCall call) {
        final String secret = call.getString("secret", "");
        if (secret == null || secret.isEmpty()) { call.reject("Nothing to save"); return; }
        if (android.os.Build.VERSION.SDK_INT < 23) { call.reject("This phone is too old for fingerprint keys"); return; }
        try {
            if (BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) != BiometricManager.BIOMETRIC_SUCCESS) {
                call.reject("No fingerprint set up on this phone");
                return;
            }
            try {
                java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
                ks.load(null);
                ks.deleteEntry(VKEY);
            } catch (Exception ignored) {}
            javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            c.init(javax.crypto.Cipher.ENCRYPT_MODE, vaultKey(true));
            bioCipher(call, c, "Use fingerprint for passwords", ci -> {
                byte[] ct = ci.doFinal(secret.getBytes("UTF-8"));
                prefs().edit()
                    .putString("vault_ct", android.util.Base64.encodeToString(ct, android.util.Base64.NO_WRAP))
                    .putString("vault_iv", android.util.Base64.encodeToString(ci.getIV(), android.util.Base64.NO_WRAP))
                    .apply();
                call.resolve();
            });
        } catch (Exception e) {
            call.reject("Couldn't set up the fingerprint: " + e.getMessage());
        }
    }

    @PluginMethod
    public void vaultBioGet(final PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT < 23) { call.reject("not set"); return; }
        try {
            String ct = prefs().getString("vault_ct", ""), iv = prefs().getString("vault_iv", "");
            javax.crypto.SecretKey k = vaultKey(false);
            if (ct.isEmpty() || iv.isEmpty() || k == null) { call.reject("not set"); return; }
            final byte[] ctb = android.util.Base64.decode(ct, android.util.Base64.NO_WRAP);
            javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            try {
                c.init(javax.crypto.Cipher.DECRYPT_MODE, k, new javax.crypto.spec.GCMParameterSpec(128, android.util.Base64.decode(iv, android.util.Base64.NO_WRAP)));
            } catch (android.security.keystore.KeyPermanentlyInvalidatedException e) {
                prefs().edit().remove("vault_ct").remove("vault_iv").apply();
                call.reject("changed");
                return;
            }
            bioCipher(call, c, "Unlock your passwords", ci -> {
                JSObject r = new JSObject();
                r.put("secret", new String(ci.doFinal(ctb), "UTF-8"));
                call.resolve(r);
            });
        } catch (Exception e) {
            call.reject("Couldn't use the fingerprint: " + e.getMessage());
        }
    }

    @PluginMethod
    public void vaultBioClear(PluginCall call) {
        prefs().edit().remove("vault_ct").remove("vault_iv").apply();
        try {
            java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            ks.deleteEntry(VKEY);
        } catch (Exception ignored) {}
        call.resolve();
    }

    /** Blocks screenshots and the recent-apps preview while passwords are on screen. */
    @PluginMethod
    public void secure(final PluginCall call) {
        final boolean on = call.getBoolean("on", false);
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }

    /** Copies text, marked sensitive so Android hides it in the clipboard preview; empty text clears the clipboard. */
    @PluginMethod
    public void clipSet(PluginCall call) {
        try {
            android.content.ClipboardManager cm = (android.content.ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            String t = call.getString("text", "");
            if (t == null || t.isEmpty()) {
                if (android.os.Build.VERSION.SDK_INT >= 28) cm.clearPrimaryClip();
                else cm.setPrimaryClip(android.content.ClipData.newPlainText("", ""));
            } else {
                android.content.ClipData d = android.content.ClipData.newPlainText("Personal Diary", t);
                if (call.getBoolean("sensitive", false) && android.os.Build.VERSION.SDK_INT >= 24) {
                    android.os.PersistableBundle ex = new android.os.PersistableBundle();
                    ex.putBoolean("android.content.extra.IS_SENSITIVE", true);
                    d.getDescription().setExtras(ex);
                }
                cm.setPrimaryClip(d);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Couldn't copy");
        }
    }

    /* ---- background check of payment emails (MailWorker) ---- */
    @PluginMethod
    public void mailBg(PluginCall call) {
        Context c = getContext();
        SharedPreferences sp = c.getSharedPreferences(MailWorker.PREFS, Context.MODE_PRIVATE);
        SharedPreferences.Editor e = sp.edit();
        boolean on = call.getBoolean("on", false);
        e.putBoolean("on", on);
        e.putString("gmail", call.getString("gmail", ""));
        e.putString("mscid", call.getString("mscid", ""));
        e.putBoolean("hide", call.getBoolean("hide", false));
        String rt = call.getString("msrt", null);
        long at = call.getLong("msrtAt", 0L);
        if (rt != null && (rt.isEmpty() || at >= sp.getLong("msrtAt", 0L))) e.putString("msrt", rt).putLong("msrtAt", at);
        e.apply();
        try {
            androidx.work.WorkManager wm = androidx.work.WorkManager.getInstance(c);
            if (on) {
                androidx.work.Constraints k = new androidx.work.Constraints.Builder().setRequiredNetworkType(androidx.work.NetworkType.CONNECTED).build();
                androidx.work.PeriodicWorkRequest w = new androidx.work.PeriodicWorkRequest.Builder(MailWorker.class, 1, java.util.concurrent.TimeUnit.HOURS).setConstraints(k).build();
                wm.enqueueUniquePeriodicWork("pd-mail", androidx.work.ExistingPeriodicWorkPolicy.KEEP, w);
            } else {
                wm.cancelUniqueWork("pd-mail");
            }
        } catch (Exception ex) {
            call.reject("Couldn't schedule the email check");
            return;
        }
        call.resolve();
    }

    /** The Outlook sign-in may have been renewed by the background check. */
    @PluginMethod
    public void mailBgGet(PluginCall call) {
        SharedPreferences sp = getContext().getSharedPreferences(MailWorker.PREFS, Context.MODE_PRIVATE);
        JSObject o = new JSObject();
        o.put("msrt", sp.getString("msrt", ""));
        o.put("msrtAt", sp.getLong("msrtAt", 0L));
        o.put("on", sp.getBoolean("on", false));
        call.resolve(o);
    }

    /** Access token for files this app creates in the user's Google Drive. */
    @PluginMethod
    public void driveToken(PluginCall call) {
        final boolean ask = call.getBoolean("interactive", true);
        java.util.List<Scope> scopes = new ArrayList<>();
        try {
            JSArray want = call.getArray("scopes");
            if (want != null) for (int i = 0; i < want.length(); i++) scopes.add(new Scope(want.getString(i)));
        } catch (Exception e) { scopes.clear(); }
        if (scopes.isEmpty()) scopes.add(new Scope("https://www.googleapis.com/auth/drive.file"));
        AuthorizationRequest.Builder rb = AuthorizationRequest.builder().setRequestedScopes(scopes);
        String acct = call.getString("account", "");
        if (acct != null && acct.contains("@")) rb.setAccount(new android.accounts.Account(acct.trim(), "com.google"));
        AuthorizationRequest req = rb.build();
        try {
            Identity.getAuthorizationClient(getActivity()).authorize(req)
                .addOnSuccessListener(res -> {
                    if (res.hasResolution()) {
                        PendingIntent pi = res.getPendingIntent();
                        if (!ask || pi == null || authL == null) { call.reject("needs-consent"); return; }
                        if (authCall != null) { authCall.reject("cancelled"); }
                        authCall = call;
                        authL.launch(new IntentSenderRequest.Builder(pi.getIntentSender()).build());
                    } else {
                        JSObject o = new JSObject();
                        o.put("token", res.getAccessToken());
                        call.resolve(o);
                    }
                })
                .addOnFailureListener(e -> call.reject("Google sign-in failed: " + e.getMessage()));
        } catch (Exception e) {
            call.reject("Google sign-in isn't available on this phone");
        }
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("due_native", Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getLaunch(PluginCall call) {
        JSObject r = new JSObject();
        r.put("data", MainActivity.pending);
        MainActivity.pending = "";
        call.resolve(r);
    }

    @PluginMethod
    public void setWidget(PluginCall call) {
        getContext().getSharedPreferences("due_widget", Context.MODE_PRIVATE).edit()
            .putString("l1", call.getString("line1", ""))
            .putString("l2", call.getString("line2", ""))
            .putString("l3", call.getString("line3", ""))
            .putString("plan", call.getString("plan", "{}"))
            .putString("attn", call.getString("attn", ""))
            .apply();
        /* the month for the calendar widget and the pinned notes, when the app sends them */
        String cal = call.getString("cal"), notes = call.getString("notes");
        SharedPreferences.Editor e = getContext().getSharedPreferences("due_widget", Context.MODE_PRIVATE).edit();
        if (cal != null && !cal.isEmpty()) e.putString("cal", cal);
        if (notes != null && !notes.isEmpty()) e.putString("notes", notes);
        String panch = call.getString("panch");
        if (panch != null && !panch.isEmpty()) e.putString("panch", panch);
        e.apply();
        DueWidget.refresh(getContext());
        call.resolve();
    }

    /** The phone's calendars: list them, put the app's dates in one (Google Calendar syncs it), read events. */
    @PluginMethod
    public void calList(PluginCall call) { if (calOk(call)) calRun(call); }

    @PluginMethod
    public void calSync(PluginCall call) { if (calOk(call)) calRun(call); }

    @PluginMethod
    public void calRead(PluginCall call) { if (calOk(call)) calRun(call); }

    private boolean calOk(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) return true;
        requestPermissionForAlias("calendar", call, "calPermission");
        return false;
    }

    @PermissionCallback
    private void calPermission(PluginCall call) {
        if (getPermissionState("calendar") == PermissionState.GRANTED) calRun(call);
        else call.reject("Calendar permission was not given");
    }

    private void calRun(final PluginCall call) {
        new Thread(() -> {
            try {
                String m = call.getMethodName();
                JSObject r = new JSObject();
                if ("calSync".equals(m)) r = JSObject.fromJSONObject(DueCal.sync(getContext(), call.getLong("cal", -1L), call.getArray("events", new JSArray())));
                else if ("calRead".equals(m)) r.put("items", DueCal.read(getContext(), call.getLong("from", 0L), call.getLong("to", 0L), call.getArray("only", new JSArray())));
                else r.put("items", DueCal.list(getContext()));
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Calendar: " + e.getMessage());
            }
        }).start();
    }

    /** Money ahead widget: the forecast and family messages, as text the app has already formatted. */
    @PluginMethod
    public void setAhead(PluginCall call) {
        getContext().getSharedPreferences("due_widget", Context.MODE_PRIVATE).edit().putString("ahead", call.getData().toString()).apply();
        DueAheadWidget.refresh(getContext());
        call.resolve();
    }

    /** Family messages: the Firebase details to check for them every 15 minutes while the app is closed (off clears them). */
    @PluginMethod
    public void nudgeCfg(PluginCall call) {
        Context c = getContext();
        boolean on = call.getBoolean("on", false);
        android.content.SharedPreferences.Editor e = c.getSharedPreferences(DueNudge.PREFS, Context.MODE_PRIVATE).edit();
        if (on) {
            e.putBoolean("on", true).putString("key", call.getString("key", "")).putString("project", call.getString("project", ""))
             .putString("space", call.getString("space", "")).putString("email", call.getString("email", "")).putString("rt", call.getString("rt", ""));
            /* merge what the app has shown with what this check has shown, so nothing pops up twice */
            String seen = call.getString("seen", null);
            if (seen != null) {
                try {
                    org.json.JSONObject have = new org.json.JSONObject(c.getSharedPreferences(DueNudge.PREFS, Context.MODE_PRIVATE).getString("seen", "{}")), add = new org.json.JSONObject(seen);
                    java.util.Iterator<String> it = add.keys();
                    while (it.hasNext()) { String k = it.next(); if (!have.has(k)) have.put(k, add.optLong(k, System.currentTimeMillis())); }
                    e.putString("seen", have.toString());
                } catch (Exception ex) { }
            }
        } else {
            e.clear();
        }
        e.apply();
        try {
            androidx.work.WorkManager wm = androidx.work.WorkManager.getInstance(c);
            if (on) {
                androidx.work.Constraints k = new androidx.work.Constraints.Builder().setRequiredNetworkType(androidx.work.NetworkType.CONNECTED).build();
                androidx.work.PeriodicWorkRequest w = new androidx.work.PeriodicWorkRequest.Builder(NudgeWorker.class, 15, java.util.concurrent.TimeUnit.MINUTES).setConstraints(k).build();
                wm.enqueueUniquePeriodicWork("pd-nudge", androidx.work.ExistingPeriodicWorkPolicy.KEEP, w);
            } else {
                wm.cancelUniqueWork("pd-nudge");
            }
        } catch (Exception ex) {
            call.reject("Couldn't schedule the family message check");
            return;
        }
        call.resolve();
    }

    /** Categories, learned shops and word rules for the pop-up's category chips. */
    @PluginMethod
    public void popCats(PluginCall call) {
        DuePopup.sp(getContext()).edit().putString("cats", call.getData().toString()).apply();
        call.resolve();
    }

    /** How pop-ups behave: tone, repeat, vibrate, ring on silent, and which kinds pop up. */
    @PluginMethod
    public void popPrefs(PluginCall call) {
        SharedPreferences p = DuePopup.sp(getContext());
        SharedPreferences.Editor e = p.edit();
        JSObject d = call.getData();
        String[] keys = {"rep", "vib", "alarm", "k_pay", "k_due", "k_rem", "k_doc", "k_bd", "k_fest", "k_budget"};
        for (String k : keys) if (d.has(k)) e.putBoolean(k, d.optBoolean(k));
        if (d.has("tone")) e.putString("tone", d.optString("tone", "chime"));
        e.apply();
        JSObject r = new JSObject();
        for (String k : keys) r.put(k, p.getBoolean(k, !"alarm".equals(k) && !"k_budget".equals(k)));
        String tone = p.getString("tone", "chime");
        r.put("tone", tone);
        if (tone.startsWith("content:")) try { r.put("name", RingtoneManager.getRingtone(getContext(), Uri.parse(tone)).getTitle(getContext())); } catch (Exception ignored) {}
        r.put("ovl", DuePopup.allowed(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void popTest(PluginCall call) {
        if (!DuePopup.on(getContext())) { call.reject("Pop-ups are not allowed over other apps"); return; }
        DuePopup.test(getContext());
        call.resolve();
    }

    @PluginMethod
    public void popResume(PluginCall call) {
        DuePopup.resume(getContext());
        call.resolve();
    }

    /** The phone's own tone picker; the tone chosen plays for pop-ups. */
    @PluginMethod
    public void pickTone(PluginCall call) {
        Intent i = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALL);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Tone for pop-ups");
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
        i.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        try { startActivityForResult(call, i, "toneResult"); } catch (Exception e) { call.reject("No tone picker on this phone"); }
    }

    @ActivityCallback
    private void toneResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri u = result != null && result.getData() != null ? result.getData().getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI) : null;
        if (u == null) { call.reject("No tone picked"); return; }
        DuePopup.sp(getContext()).edit().putString("tone", u.toString()).apply();
        JSObject r = new JSObject();
        r.put("tone", u.toString());
        try { r.put("name", RingtoneManager.getRingtone(getContext(), u).getTitle(getContext())); } catch (Exception ignored) {}
        call.resolve(r);
    }

    /** Share a note or any text to WhatsApp, mail and other apps. */
    @PluginMethod
    public void shareText(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
            String t = call.getString("title", "");
            if (t != null && !t.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, t);
            Intent ch = Intent.createChooser(i, t == null || t.isEmpty() ? "Share" : t);
            ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(ch);
            call.resolve();
        } catch (Exception ex) {
            call.reject("Couldn’t share");
        }
    }

    /** Speech to text through the phone's own voice typing screen (no microphone permission needed). */
    @PluginMethod
    public void listen(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "en-IN"));
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, call.getString("prompt", "Say the amount, place and category"));
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        try {
            startActivityForResult(call, i, "listenDone");
        } catch (ActivityNotFoundException e) {
            call.reject("No voice typing app on this phone");
        } catch (Exception e) {
            call.reject("Couldn't start voice typing");
        }
    }

    @ActivityCallback
    private void listenDone(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent d = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || d == null) { call.reject("cancelled"); return; }
        ArrayList<String> r = d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        JSObject o = new JSObject();
        JSArray a = new JSArray();
        if (r != null) for (String x : r) a.put(x);
        o.put("text", r != null && !r.isEmpty() ? r.get(0) : "");
        o.put("all", a);
        call.resolve(o);
    }

    @PluginMethod
    public void readSms(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            requestPermissionForAlias("sms", call, "smsPermission");
            return;
        }
        doReadSms(call);
    }

    @PermissionCallback
    private void smsPermission(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) doReadSms(call);
        else call.reject("SMS permission was not given");
    }

    private void doReadSms(PluginCall call) {
        long since = 0;
        try { since = Long.parseLong(call.getString("since", "0")); } catch (Exception ignored) {}
        JSArray list = new JSArray();
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(Uri.parse("content://sms/inbox"),
                new String[] { "_id", "address", "body", "date" }, "date > ?",
                new String[] { String.valueOf(since) }, "date DESC");
            int n = 0;
            int max = call.getInt("max", 150);
            while (c != null && c.moveToNext() && n < max) {
                JSObject m = new JSObject();
                m.put("id", c.getString(0));
                m.put("address", c.getString(1));
                m.put("body", c.getString(2));
                m.put("date", String.valueOf(c.getLong(3)));
                list.put(m);
                n++;
            }
        } catch (Exception e) {
            call.reject("Could not read messages: " + e.getMessage());
            return;
        } finally {
            if (c != null) c.close();
        }
        JSObject r = new JSObject();
        r.put("messages", list);
        call.resolve(r);
    }

    /** Birthdays, anniversaries and other dates saved with the phone's contacts. */
    @PluginMethod
    public void contactDates(PluginCall call) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) {
            requestPermissionForAlias("contacts", call, "contactsPermission");
            return;
        }
        doContactDates(call);
    }

    @PermissionCallback
    private void contactsPermission(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) doContactDates(call);
        else call.reject("Contacts permission was not given");
    }

    private void doContactDates(PluginCall call) {
        JSArray list = new JSArray();
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(android.provider.ContactsContract.Data.CONTENT_URI,
                new String[] {
                    android.provider.ContactsContract.Data.DISPLAY_NAME,
                    android.provider.ContactsContract.CommonDataKinds.Event.START_DATE,
                    android.provider.ContactsContract.CommonDataKinds.Event.TYPE,
                    android.provider.ContactsContract.CommonDataKinds.Event.LABEL
                },
                android.provider.ContactsContract.Data.MIMETYPE + " = ?",
                new String[] { android.provider.ContactsContract.CommonDataKinds.Event.CONTENT_ITEM_TYPE }, null);
            int n = 0;
            while (c != null && c.moveToNext() && n < 3000) {
                JSObject m = new JSObject();
                m.put("name", c.getString(0));
                m.put("date", c.getString(1));
                m.put("type", c.isNull(2) ? 0 : c.getInt(2));
                m.put("label", c.getString(3));
                list.put(m);
                n++;
            }
        } catch (Exception e) {
            call.reject("Could not read contacts: " + e.getMessage());
            return;
        } finally {
            if (c != null) c.close();
        }
        JSObject r = new JSObject();
        r.put("items", list);
        call.resolve(r);
    }

    @PluginMethod
    public void saveDownload(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Needs Android 10 or newer");
            return;
        }
        try {
            String name = call.getString("name", "due-and-spend-backup.json");
            String text = call.getString("text", "");
            ContentResolver cr = getContext().getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, call.getString("mime", "application/json"));
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DueAndSpend");
            Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) { call.reject("Could not create the file"); return; }
            String b64 = call.getString("b64", "");
            byte[] bytes = b64 != null && !b64.isEmpty() ? android.util.Base64.decode(b64, android.util.Base64.DEFAULT) : text.getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = cr.openOutputStream(uri)) {
                if (os == null) { call.reject("Could not open the file"); return; }
                os.write(bytes);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Backup failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void notifStatus(PluginCall call) {
        JSObject r = new JSObject();
        boolean on = false;
        try {
            on = androidx.core.app.NotificationManagerCompat.getEnabledListenerPackages(getContext())
                .contains(getContext().getPackageName());
        } catch (Exception ignored) {}
        r.put("enabled", on);
        r.put("conn", String.valueOf(DueNotifListener.getLong(getContext(), "conn")));
        r.put("disc", String.valueOf(DueNotifListener.getLong(getContext(), "disc")));
        r.put("seen", String.valueOf(DueNotifListener.getLong(getContext(), "seen")));
        r.put("sms", getPermissionState("sms") == PermissionState.GRANTED);
        if (on && call.getBoolean("rebind", false)) {
            try {
                android.content.ComponentName cn = new android.content.ComponentName(getContext(), DueNotifListener.class);
                android.content.pm.PackageManager pm = getContext().getPackageManager();
                pm.setComponentEnabledSetting(cn, android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED, android.content.pm.PackageManager.DONT_KILL_APP);
                pm.setComponentEnabledSetting(cn, android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED, android.content.pm.PackageManager.DONT_KILL_APP);
                if (Build.VERSION.SDK_INT >= 24) android.service.notification.NotificationListenerService.requestRebind(cn);
            } catch (Exception ignored) {}
        }
        call.resolve(r);
    }

    @PluginMethod
    public void notifLog(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("items", new JSArray(DueNotifListener.getLog(getContext())));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Could not read the alert log");
        }
    }

    @PluginMethod
    public void readClip(PluginCall call) {
        JSObject r = new JSObject();
        String t = "";
        try {
            android.content.ClipboardManager cm = (android.content.ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
                CharSequence c = cm.getPrimaryClip().getItemAt(0).coerceToText(getContext());
                if (c != null) t = c.toString();
            }
        } catch (Exception ignored) {}
        r.put("text", t.length() > 2000 ? t.substring(0, 2000) : t);
        call.resolve(r);
    }

    /** Can notifications pop up on the screen? Notifications on, and each channel at high importance. */
    @PluginMethod
    public void popStatus(PluginCall call) {
        try {
            call.resolve(JSObject.fromJSONObject(DuePay.popState(getContext())));
        } catch (Exception e) {
            call.reject("Could not read the notification settings");
        }
    }

    /** Opens the phone's settings for one channel (where "Pop on screen" / "Banners" is), or for the app's notifications. */
    @PluginMethod
    public void popSettings(PluginCall call) {
        try {
            DuePay.channels(getContext());
            String ch = call.getString("channel", "");
            android.content.Intent i;
            boolean on = androidx.core.app.NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
            if (Build.VERSION.SDK_INT >= 26 && on && ch != null && !ch.isEmpty()) {
                i = new android.content.Intent(android.provider.Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
                i.putExtra(android.provider.Settings.EXTRA_CHANNEL_ID, ch);
            } else if (Build.VERSION.SDK_INT >= 26) {
                i = new android.content.Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            } else {
                i = new android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                i.setData(android.net.Uri.parse("package:" + getContext().getPackageName()));
            }
            if (Build.VERSION.SDK_INT >= 26) i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open the settings");
        }
    }

    /** "Display over other apps", where the pop-up card is allowed. */
    @PluginMethod
    public void ovlSettings(PluginCall call) {
        try {
            android.content.Intent i;
            if (Build.VERSION.SDK_INT >= 23) {
                i = new android.content.Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + getContext().getPackageName()));
            } else {
                i = new android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:" + getContext().getPackageName()));
            }
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open the settings");
        }
    }

    @PluginMethod
    public void ovlSet(PluginCall call) {
        DuePopup.set(getContext(), Boolean.TRUE.equals(call.getBoolean("on", true)));
        JSObject r = new JSObject();
        r.put("ovl", DuePopup.allowed(getContext()));
        r.put("ovlOn", DuePopup.wanted(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void openNotifSettings(PluginCall call) {
        try {
            android.content.Intent i = new android.content.Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open notification settings");
        }
    }

    @PluginMethod
    public void readNotifs(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("items", new JSArray(DueNotifListener.take(getContext())));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Could not read payment alerts");
        }
    }

    /** Deletes this app's older backup files in Downloads, keeping the newest ones. */
    @PluginMethod
    public void pruneBackups(PluginCall call) {
        int removed = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            int keep = call.getInt("keep", 14);
            String prefix = call.getString("prefix", "due-and-spend-backup-");
            Cursor c = null;
            try {
                ContentResolver cr = getContext().getContentResolver();
                Uri base = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                c = cr.query(base, new String[] { MediaStore.MediaColumns._ID },
                    MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?", new String[] { prefix + "%" },
                    MediaStore.MediaColumns.DATE_ADDED + " DESC");
                int n = 0;
                while (c != null && c.moveToNext()) {
                    n++;
                    if (n <= keep) continue;
                    try {
                        removed += cr.delete(android.content.ContentUris.withAppendedId(base, c.getLong(0)), null, null);
                    } catch (Exception ignored) {}
                }
            } catch (Exception ignored) {
            } finally {
                if (c != null) c.close();
            }
        }
        JSObject r = new JSObject();
        r.put("removed", removed);
        call.resolve(r);
    }

    /** Opens an attached file in another app (PDF viewer, gallery). */
    @PluginMethod
    public void openFile(PluginCall call) {
        try {
            String name = call.getString("name", "file").replaceAll("[^A-Za-z0-9._ -]", "_");
            String mime = call.getString("mime", "*/*");
            byte[] data = android.util.Base64.decode(call.getString("data", ""), android.util.Base64.DEFAULT);
            java.io.File dir = new java.io.File(getContext().getCacheDir(), "shared");
            if (!dir.exists()) dir.mkdirs();
            java.io.File f = new java.io.File(dir, name);
            try (java.io.FileOutputStream out = new java.io.FileOutputStream(f)) { out.write(data); }
            Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW);
            i.setDataAndType(uri, mime == null || mime.isEmpty() ? "*/*" : mime);
            i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
            android.content.Intent chooser = android.content.Intent.createChooser(i, "Open with");
            chooser.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open the file: " + e.getMessage());
        }
    }

    /** Opens a web link (WhatsApp, a download) outside the app. */
    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW, Uri.parse(call.getString("url", "")));
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open the link");
        }
    }

    /** Downloads the newer APK from the GitHub release and opens Android's installer. */
    @PluginMethod
    public void installApk(PluginCall call) {
        final String url = call.getString("url", "");
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            try {
                android.content.Intent s = new android.content.Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
                s.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(s);
            } catch (Exception ignored) {}
            JSObject r = new JSObject();
            r.put("needPermission", true);
            call.resolve(r);
            return;
        }
        new Thread(() -> {
            try {
                java.io.File dir = new java.io.File(getContext().getCacheDir(), "shared");
                if (!dir.exists()) dir.mkdirs();
                java.io.File f = new java.io.File(dir, "personal-diary-update.apk");
                String u = url;
                java.net.HttpURLConnection c = null;
                for (int hop = 0; hop < 6; hop++) {
                    c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(60000);
                    int code = c.getResponseCode();
                    if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) { u = new java.net.URL(new java.net.URL(u), c.getHeaderField("Location")).toString(); c.disconnect(); continue; }
                    if (code != 200) throw new Exception("HTTP " + code);
                    break;
                }
                try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream out = new java.io.FileOutputStream(f)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                }
                if (f.length() < 100000) throw new Exception("The download looks incomplete");
                Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
                android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                JSObject r = new JSObject();
                r.put("started", true);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Update download failed: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().moveTaskToBack(true));
    }

    @PluginMethod
    public void canAuth(PluginCall call) {
        JSObject r = new JSObject();
        boolean ok = false;
        try {
            ok = BiometricManager.from(getContext()).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                == BiometricManager.BIOMETRIC_SUCCESS;
        } catch (Exception ignored) {}
        r.put("ok", ok);
        call.resolve(r);
    }

    /** Stores the PIN inside the app's private storage so a fingerprint can unlock; an empty PIN clears it. */
    @PluginMethod
    public void setPin(PluginCall call) {
        String pin = call.getString("pin", "");
        if (pin == null || pin.isEmpty()) prefs().edit().remove("pin").apply();
        else prefs().edit().putString("pin", pin).apply();
        call.resolve();
    }

    @PluginMethod
    public void auth(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt prompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            JSObject r = new JSObject();
                            r.put("ok", true);
                            r.put("pin", prefs().getString("pin", ""));
                            call.resolve(r);
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            call.reject(String.valueOf(errString));
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock Personal Diary")
                    .setNegativeButtonText("Use PIN")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                    .build();
                prompt.authenticate(info);
            } catch (Exception e) {
                call.reject("Fingerprint is not available: " + e.getMessage());
            }
        });
    }
}
''')

write(os.path.join(JAVA, "MailWorker.java"), r'''
package com.personaldiary.app;

import android.accounts.Account;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.tasks.Tasks;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Checks Gmail and Outlook for new bank payment emails about once an hour and shows one notification. */
public class MailWorker extends Worker {
    static final String PREFS = "due_mail";
    static final String GMAIL = "https://www.googleapis.com/auth/gmail.readonly";
    static final String Q = "(debited OR credited OR spent OR \"transaction\" OR purchase OR \"card ending\" OR \"a/c\" OR \"has been used\" OR \"payment of\" OR transferred OR UPI OR IMPS OR NEFT) -category:promotions -category:social";
    static final Pattern PAY = Pattern.compile("(?i)(debit|credit|spent|transaction|purchase|card ending|a/c|used for|payment|transferred|upi|imps|neft|withdraw)");
    static final Pattern AMT = Pattern.compile("(?i)(INR|Rs\\.?|₹|QAR|QR|USD|AED)\\s*[\\d,]*\\d");

    public MailWorker(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

    private static String http(String url, String token, String method, String form) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(20000);
        c.setRequestMethod(method);
        if (token != null) c.setRequestProperty("Authorization", "Bearer " + token);
        if (form != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
            c.getOutputStream().write(form.getBytes("UTF-8"));
        }
        int code = c.getResponseCode();
        InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int n;
        while (in != null && (n = in.read(b)) > 0) out.write(b, 0, n);
        c.disconnect();
        if (code >= 400) throw new Exception("HTTP " + code);
        return out.toString("UTF-8");
    }

    private static String enc(String s) throws Exception { return URLEncoder.encode(s, "UTF-8"); }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!sp.getBoolean("on", false)) return Result.success();
        List<String> seen = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(sp.getString("seen", "[]"));
            for (int i = 0; i < a.length(); i++) seen.add(a.getString(i));
        } catch (Exception ignored) {}
        List<String[]> found = new ArrayList<>();

        String gm = sp.getString("gmail", "");
        if (gm.contains("@")) {
            try {
                AuthorizationRequest req = AuthorizationRequest.builder()
                    .setRequestedScopes(Collections.singletonList(new Scope(GMAIL)))
                    .setAccount(new Account(gm, "com.google")).build();
                AuthorizationResult r = Tasks.await(Identity.getAuthorizationClient(ctx).authorize(req), 40, TimeUnit.SECONDS);
                String tok = r.hasResolution() ? null : r.getAccessToken();
                if (tok != null) {
                    JSONObject list = new JSONObject(http("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=15&q=" + enc(Q + " newer_than:2d"), tok, "GET", null));
                    JSONArray ms = list.optJSONArray("messages");
                    for (int i = 0; ms != null && i < ms.length(); i++) {
                        String id = "g" + ms.getJSONObject(i).getString("id");
                        if (seen.contains(id)) continue;
                        JSONObject m = new JSONObject(http("https://gmail.googleapis.com/gmail/v1/users/me/messages/" + ms.getJSONObject(i).getString("id") + "?format=metadata&metadataHeaders=Subject&metadataHeaders=From", tok, "GET", null));
                        String subj = "", from = "";
                        JSONObject pl = m.optJSONObject("payload");
                        JSONArray hs = pl == null ? null : pl.optJSONArray("headers");
                        for (int j = 0; hs != null && j < hs.length(); j++) {
                            JSONObject h = hs.getJSONObject(j);
                            if ("Subject".equalsIgnoreCase(h.optString("name"))) subj = h.optString("value", "");
                            if ("From".equalsIgnoreCase(h.optString("name"))) from = h.optString("value", "").replaceAll("<.*>", "").replace("\"", "").trim();
                        }
                        found.add(new String[]{id, (subj.isEmpty() ? "" : subj + ". ") + m.optString("snippet", ""), from, subj});
                    }
                }
            } catch (Exception ignored) {}
        }

        String rt = sp.getString("msrt", ""), cid = sp.getString("mscid", "");
        if (!rt.isEmpty() && !cid.isEmpty()) {
            try {
                JSONObject t = new JSONObject(http("https://login.microsoftonline.com/consumers/oauth2/v2.0/token", null, "POST",
                    "client_id=" + enc(cid) + "&grant_type=refresh_token&refresh_token=" + enc(rt) + "&scope=" + enc("offline_access Mail.Read")));
                String tok = t.optString("access_token", "");
                if (t.has("refresh_token")) sp.edit().putString("msrt", t.getString("refresh_token")).putLong("msrtAt", System.currentTimeMillis()).apply();
                if (!tok.isEmpty()) {
                    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
                    f.setTimeZone(TimeZone.getTimeZone("UTC"));
                    String since = f.format(new Date(System.currentTimeMillis() - 2L * 86400000L));
                    JSONObject list = new JSONObject(http("https://graph.microsoft.com/v1.0/me/messages?$top=25&$select=id,subject,bodyPreview,from&$orderby=" + enc("receivedDateTime desc") + "&$filter=" + enc("receivedDateTime ge " + since), tok, "GET", null));
                    JSONArray ms = list.optJSONArray("value");
                    for (int i = 0; ms != null && i < ms.length(); i++) {
                        JSONObject m = ms.getJSONObject(i);
                        String id = m.getString("id");
                        String key = "o" + (id.length() > 40 ? id.substring(id.length() - 40) : id);
                        if (seen.contains(key)) continue;
                        String txt = m.optString("subject", "") + ": " + m.optString("bodyPreview", "");
                        JSONObject fe = m.optJSONObject("from") == null ? null : m.optJSONObject("from").optJSONObject("emailAddress");
                        found.add(new String[]{key, txt, fe == null ? "" : fe.optString("name", fe.optString("address", "")), m.optString("subject", "")});
                    }
                }
            } catch (Exception ignored) {}
        }

        List<String> pay = new ArrayList<>();
        List<String[]> payItems = new ArrayList<>();
        for (String[] x : found) {
            seen.add(x[0]);
            if (PAY.matcher(x[1]).find() && AMT.matcher(x[1]).find() && DuePay.notPay(x[1]) == null) { pay.add(x[1]); payItems.add(x); }
        }
        while (seen.size() > 300) seen.remove(0);
        sp.edit().putString("seen", new JSONArray(seen).toString()).apply();
        boolean primed = sp.getBoolean("primed", false);
        if (!primed) { sp.edit().putBoolean("primed", true).apply(); return Result.success(); }
        if (pay.isEmpty()) return Result.success();
        if (DuePay.on(ctx)) {
            List<String> left = new ArrayList<>();
            for (String[] x : payItems) {
                if (DuePay.parse(x[1], "mail", x.length > 3 ? x[3] : "") == null) { left.add(x[1]); continue; }
                DuePay.pop(ctx, "m:" + x[0], "Email \u00B7 " + (x.length > 2 && !x[2].isEmpty() ? x[2] : "payment email"), x[1], "mail", x.length > 3 ? x[3] : "");
            }
            if (left.isEmpty()) return Result.success();
            pay = left;
        }
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel("pd_mail") == null)
                nm.createNotificationChannel(new NotificationChannel("pd_mail", "Payment emails", NotificationManager.IMPORTANCE_DEFAULT));
            Intent i = new Intent(ctx, MainActivity.class);
            i.setAction("com.personaldiary.app.REVIEW");
            i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            i.putExtra("add", "review");
            PendingIntent pi = PendingIntent.getActivity(ctx, 77, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            boolean hide = sp.getBoolean("hide", false);
            String title = pay.size() == 1 ? "New payment email" : pay.size() + " new payment emails";
            String body = hide ? "Tap to review in Personal Diary" : pay.get(0);
            if (body.length() > 160) body = body.substring(0, 157) + "...";
            NotificationCompat.Builder nb = new NotificationCompat.Builder(ctx, "pd_mail")
                .setSmallIcon(ctx.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setContentIntent(pi)
                .setAutoCancel(true);
            NotificationManagerCompat.from(ctx).notify(7701, nb.build());
        } catch (SecurityException ignored) {
        } catch (Exception ignored) {}
        return Result.success();
    }
}
''')

write(os.path.join(JAVA, "DueNudge.java"), r'''
package com.personaldiary.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Family messages: a reminder or a question one phone sends to another through the family's own Firebase space.
 *  The app shows them at once while it is open; this checks every 15 minutes when it is closed. */
public class DueNudge {
    static final String PREFS = "due_nudge";
    static final String CH = "pd_alerts";
    static final long WEEK = 7L * 86400000L;

    static String fs(JSONObject f, String k) { JSONObject v = f == null ? null : f.optJSONObject(k); return v == null ? "" : v.optString("stringValue", ""); }
    static long fl(JSONObject f, String k) { JSONObject v = f == null ? null : f.optJSONObject(k); if (v == null) return 0; if (v.has("integerValue")) return Long.parseLong(v.optString("integerValue", "0")); return (long) v.optDouble("doubleValue", 0); }
    static boolean fb(JSONObject f, String k) { JSONObject v = f == null ? null : f.optJSONObject(k); return v != null && v.optBoolean("booleanValue", false); }

    /** The messages in a Firestore document that are for me, not answered, not shown yet and from the last week. */
    static List<JSONObject> pending(String doc, String me, JSONObject seen, long now) throws Exception {
        List<JSONObject> out = new ArrayList<>();
        JSONObject d = new JSONObject(doc), f = d.optJSONObject("fields");
        JSONObject items = f == null ? null : f.optJSONObject("items");
        JSONObject av = items == null ? null : items.optJSONObject("arrayValue");
        JSONArray vals = av == null ? null : av.optJSONArray("values");
        if (vals == null) return out;
        me = me == null ? "" : me.trim().toLowerCase();
        for (int i = 0; i < vals.length(); i++) {
            JSONObject mv = vals.optJSONObject(i), m = mv == null ? null : mv.optJSONObject("mapValue"), x = m == null ? null : m.optJSONObject("fields");
            if (x == null) continue;
            String id = fs(x, "id"), from = fs(x, "from").toLowerCase(), to = fs(x, "to").toLowerCase();
            if (id.isEmpty() || fb(x, "done") || from.equals(me) || seen.has(id)) continue;
            if (!(to.equals(me) || to.equals("all"))) continue;
            long t = fl(x, "t");
            if (t > 0 && now - t > WEEK) continue;
            JSONObject o = new JSONObject();
            o.put("id", id); o.put("name", fs(x, "fromName").isEmpty() ? from : fs(x, "fromName")); o.put("text", fs(x, "text")); o.put("kind", fs(x, "kind")); o.put("t", t);
            out.add(o);
        }
        return out;
    }

    static String http(String url, String method, String body, String token) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(20000);
        c.setRequestMethod(method);
        if (token != null) c.setRequestProperty("Authorization", "Bearer " + token);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
            c.getOutputStream().write(body.getBytes("UTF-8"));
        }
        int code = c.getResponseCode();
        InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        int n;
        while (in != null && (n = in.read(b)) > 0) out.write(b, 0, n);
        c.disconnect();
        if (code >= 400) throw new Exception("HTTP " + code);
        return out.toString("UTF-8");
    }

    static String enc(String s) throws Exception { return URLEncoder.encode(s, "UTF-8"); }

    /** Sign in with the saved Firebase refresh token, read the family's messages, and pop up the new ones. */
    static void check(Context c) throws Exception {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("on", false)) return;
        String key = p.getString("key", ""), proj = p.getString("project", ""), space = p.getString("space", ""), me = p.getString("email", ""), rt = p.getString("rt", "");
        if (key.isEmpty() || proj.isEmpty() || space.isEmpty() || rt.isEmpty() || me.isEmpty()) return;
        JSONObject tok = new JSONObject(http("https://securetoken.googleapis.com/v1/token?key=" + enc(key), "POST", "grant_type=refresh_token&refresh_token=" + enc(rt), null));
        String id = tok.optString("id_token", "");
        if (tok.has("refresh_token")) p.edit().putString("rt", tok.optString("refresh_token", rt)).apply();
        if (id.isEmpty()) return;
        String doc = http("https://firestore.googleapis.com/v1/projects/" + enc(proj) + "/databases/(default)/documents/spaces/" + enc(space + "__nudge"), "GET", null, id);
        JSONObject seen = new JSONObject(p.getString("seen", "{}"));
        long now = System.currentTimeMillis();
        for (JSONObject o : pending(doc, me, seen, now)) {
            post(c, o.optString("id"), o.optString("name"), o.optString("text"));
            seen.put(o.optString("id"), now);
        }
        /* keep the list of shown messages short */
        Iterator<String> it = seen.keys();
        List<String> old = new ArrayList<>();
        while (it.hasNext()) { String k = it.next(); if (now - seen.optLong(k, 0) > 2 * WEEK) old.add(k); }
        for (String k : old) seen.remove(k);
        p.edit().putString("seen", seen.toString()).apply();
    }

    /** A message on the alerts channel: it pops up on the screen (and as a sticky card when pop-ups are on). */
    static void post(Context c, String id, String name, String text) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Dues and alerts", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Pops up for bills and dues, family messages, expiring documents and budget warnings");
                nm.createNotificationChannel(ch);
            }
        }
        int nid = 23000 + Math.abs(id.hashCode() % 900);
        Intent open = new Intent(c, MainActivity.class);
        open.setAction("com.personaldiary.app.NUDGE_OPEN");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("add", "nudge:" + id);
        PendingIntent po = PendingIntent.getActivity(c, nid, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String title = "Message from " + (name == null || name.isEmpty() ? "family" : name);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH)
            .setSmallIcon(c.getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentIntent(po)
            .setAutoCancel(true);
        try { NotificationManagerCompat.from(c).notify(nid, b.build()); } catch (SecurityException e) { }
    }
}
''')

write(os.path.join(JAVA, "NudgeWorker.java"), r'''
package com.personaldiary.app;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

public class NudgeWorker extends Worker {
    public NudgeWorker(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }
    @NonNull @Override public Result doWork() {
        try { DueNudge.check(getApplicationContext()); } catch (Exception e) { }
        return Result.success();
    }
}
''')

write(os.path.join(JAVA, "DueWidget.java"), r'''
package com.personaldiary.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Today's plan on the home screen, then what is coming up. The app writes a week of days ahead, so the widget
    stays right after midnight and drops what is over, even when the app isn't opened. Bigger text; on a small
    widget fewer lines are shown instead of cutting words. */
public class DueWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context, height(manager, id)));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        try { manager.updateAppWidget(id, build(context, height(manager, id))); } catch (Exception ignored) {}
    }

    /** The widget's height on the screen in dp (0 when the launcher doesn't say). */
    static int height(AppWidgetManager m, int id) {
        try {
            Bundle o = m.getAppWidgetOptions(id);
            return o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        } catch (Exception e) {
            return 0;
        }
    }

    static RemoteViews build(Context c) { return build(c, 0); }

    static RemoteViews build(Context c, int h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_widget);
        SharedPreferences p = c.getSharedPreferences("due_widget", Context.MODE_PRIVATE);
        String head = p.getString("l1", "Personal Diary"), money = p.getString("l2", "Open the app once to fill this in"), plan = p.getString("l3", ""), attn = p.getString("attn", ""), label = "", upLabel = "";
        CharSequence up = "";
        int planMax = h <= 0 ? 5 : h < 200 ? 2 : h < 260 ? 3 : h < 330 ? 4 : 6;
        int upMax = h <= 0 ? 3 : h < 200 ? 0 : h < 260 ? 1 : h < 330 ? 3 : 5;
        try {
            JSONObject j = new JSONObject(p.getString("plan", "{}"));
            JSONObject days = j.optJSONObject("days");
            if (days != null && days.length() > 0) {
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                money = j.optString("money", money);
                label = j.optString("label", "TODAY");
                JSONObject d = days.optJSONObject(today);
                if (d != null) {
                    head = d.optString("hd", head);
                    Calendar k = Calendar.getInstance();
                    int nowMin = Math.max(0, k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE) - 30);
                    JSONArray it = d.optJSONArray("items");
                    StringBuilder b = new StringBuilder();
                    int shown = 0, past = 0, left = 0;
                    for (int i = 0; it != null && i < it.length(); i++) {
                        JSONObject o = it.optJSONObject(i);
                        if (o == null) continue;
                        String t = o.optString("t", "");
                        if (t.length() == 5) {
                            try {
                                int m = Integer.parseInt(t.substring(0, 2)) * 60 + Integer.parseInt(t.substring(3));
                                if (m < nowMin) { past++; continue; }
                            } catch (Exception ignored) {}
                        }
                        if (shown >= planMax) { left++; continue; }
                        if (shown > 0) b.append("\n");
                        b.append(o.optString("x", ""));
                        shown++;
                    }
                    if (left > 0) b.append("\n+").append(left).append(" more today");
                    plan = shown > 0 ? b.toString() : past > 0 ? d.optString("over", "All done for today ✓") : d.optString("none", "Nothing planned today");
                    JSONArray u = d.optJSONArray("up");
                    if (u != null) {
                        SpannableStringBuilder s = new SpannableStringBuilder();
                        int n = 0;
                        for (int i = 0; i < u.length() && n < upMax; i++) {
                            JSONObject o = u.optJSONObject(i);
                            if (o == null) continue;
                            if (n > 0) s.append("\n");
                            int a = s.length();
                            s.append(o.optString("w", ""));
                            s.setSpan(new StyleSpan(Typeface.BOLD), a, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                            s.setSpan(new ForegroundColorSpan(0xFF8FE0C8), a, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                            s.append("  ").append(o.optString("x", ""));
                            n++;
                        }
                        if (n > 0) { up = s; upLabel = j.optString("up", "COMING UP"); }
                    } else if (upMax > 0) {
                        up = d.optString("next", "");
                    }
                } else {
                    head = "Personal Diary";
                    plan = "Open the app to bring today’s plan up to date";
                }
            }
        } catch (Exception ignored) {}
        v.setTextViewText(R.id.w_l1, head);
        v.setTextViewText(R.id.w_l2, money);
        v.setViewVisibility(R.id.w_l2, money.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_plt, label);
        v.setViewVisibility(R.id.w_plt, label.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_l3, plan);
        v.setViewVisibility(R.id.w_l3, plan.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_upt, upLabel);
        v.setViewVisibility(R.id.w_upt, upLabel.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_next, up);
        v.setViewVisibility(R.id.w_next, up.length() == 0 ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_attn, attn);
        v.setViewVisibility(R.id.w_attn, attn.isEmpty() || (h > 0 && h < 200) ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.w_mic, open(c, 4, "voice"));
        v.setOnClickPendingIntent(R.id.w_root, open(c, 0, null));
        v.setOnClickPendingIntent(R.id.w_l1, open(c, 5, "today"));
        v.setOnClickPendingIntent(R.id.w_l3, open(c, 5, "today"));
        v.setOnClickPendingIntent(R.id.w_next, open(c, 5, "today"));
        v.setOnClickPendingIntent(R.id.w_attn, open(c, 6, "review"));
        v.setOnClickPendingIntent(R.id.w_out, open(c, 1, "out"));
        v.setOnClickPendingIntent(R.id.w_in, open(c, 2, "in"));
        v.setOnClickPendingIntent(R.id.w_sms, open(c, 3, "sms"));
        return v;
    }

    /** Opens the app; "add" says where (a day, a note, Payment review). Each request number is its own tap. */
    static PendingIntent open(Context c, int request, String add) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction("com.personaldiary.app.WIDGET_" + request);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (add != null) i.putExtra("add", add);
        return PendingIntent.getActivity(c, request, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, DueWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c, height(m, id)));
        } catch (Exception ignored) {}
        DueCalWidget.refresh(c);
        DueNotesWidget.refresh(c);
        DuePanchWidget.refresh(c);
        DueAheadWidget.refresh(c);
    }
}
''')

write(os.path.join(JAVA, "DueCalWidget.java"), r'''
package com.personaldiary.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** The month on the home screen: Tamil dates, holidays in red, and dots for festivals, reminders, birthdays,
    dues and notes. Today is worked out on the phone, so the page turns at midnight without opening the app.
    Tap a day to open it in the app; the arrows show other months. */
public class DueCalWidget extends AppWidgetProvider {
    static final int[] CELLS = {R.id.wc0, R.id.wc1, R.id.wc2, R.id.wc3, R.id.wc4, R.id.wc5, R.id.wc6, R.id.wc7, R.id.wc8, R.id.wc9, R.id.wc10, R.id.wc11, R.id.wc12, R.id.wc13, R.id.wc14, R.id.wc15, R.id.wc16, R.id.wc17, R.id.wc18, R.id.wc19, R.id.wc20, R.id.wc21, R.id.wc22, R.id.wc23, R.id.wc24, R.id.wc25, R.id.wc26, R.id.wc27, R.id.wc28, R.id.wc29, R.id.wc30, R.id.wc31, R.id.wc32, R.id.wc33, R.id.wc34, R.id.wc35, R.id.wc36, R.id.wc37, R.id.wc38, R.id.wc39, R.id.wc40, R.id.wc41};
    static final int[] HEADS = {R.id.wh0, R.id.wh1, R.id.wh2, R.id.wh3, R.id.wh4, R.id.wh5, R.id.wh6};
    static final String ACT = "com.personaldiary.app.CAL_";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        SharedPreferences p = c.getSharedPreferences("due_widget", Context.MODE_PRIVATE);
        /* back to this month a while after looking at another one */
        if (p.getInt("cal_off", 0) != 0 && System.currentTimeMillis() - p.getLong("cal_at", 0) > 10 * 60000L) p.edit().putInt("cal_off", 0).apply();
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i == null ? null : i.getAction();
        if (a != null && a.startsWith(ACT)) {
            SharedPreferences p = c.getSharedPreferences("due_widget", Context.MODE_PRIVATE);
            int off = p.getInt("cal_off", 0);
            if (a.endsWith("PREV")) off = Math.max(-1, off - 1);
            else if (a.endsWith("NEXT")) off = Math.min(4, off + 1);
            else off = 0;
            p.edit().putInt("cal_off", off).putLong("cal_at", System.currentTimeMillis()).apply();
            refresh(c);
            return;
        }
        super.onReceive(c, i);
    }

    static String iso(Calendar k) {
        return String.format(Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
    }

    static void dot(SpannableStringBuilder b, int color) {
        int a = b.length();
        b.append("●");
        b.setSpan(new ForegroundColorSpan(color), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_cal_widget);
        SharedPreferences p = c.getSharedPreferences("due_widget", Context.MODE_PRIVATE);
        JSONObject j;
        try { j = new JSONObject(p.getString("cal", "{}")); } catch (Exception e) { j = new JSONObject(); }
        JSONObject days = j.optJSONObject("d"), mt = j.optJSONObject("mt"), ft = j.optJSONObject("ft");
        JSONArray wk = j.optJSONArray("wk");
        int off = p.getInt("cal_off", 0);
        Calendar now = Calendar.getInstance();
        String today = iso(now);
        Calendar m = Calendar.getInstance();
        m.set(Calendar.DAY_OF_MONTH, 1);
        m.add(Calendar.MONTH, off);
        String mk = String.format(Locale.US, "%04d-%02d", m.get(Calendar.YEAR), m.get(Calendar.MONTH) + 1);
        v.setTextViewText(R.id.wc_title, new SimpleDateFormat("MMMM yyyy", Locale.ENGLISH).format(m.getTime()));
        String sub = mt != null ? mt.optString(mk, "") : "";
        v.setTextViewText(R.id.wc_sub, sub);
        v.setViewVisibility(R.id.wc_sub, sub.isEmpty() ? View.GONE : View.VISIBLE);
        for (int i = 0; i < 7; i++) v.setTextViewText(HEADS[i], wk != null && wk.length() == 7 ? wk.optString(i, "") : "MTWTFSS".substring(i, i + 1));
        int lead = (m.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        int month = m.get(Calendar.MONTH), dim = m.getActualMaximum(Calendar.DAY_OF_MONTH);
        Calendar d = (Calendar) m.clone();
        d.add(Calendar.DAY_OF_MONTH, -lead);
        for (int i = 0; i < CELLS.length; i++) {
            String id = iso(d);
            boolean in = d.get(Calendar.MONTH) == month, isToday = id.equals(today);
            JSONArray info = days != null ? days.optJSONArray(id) : null;
            String ta = info != null ? info.optString(0, "") : "", fl = info != null ? info.optString(1, "") : "";
            boolean hol = fl.indexOf('h') >= 0;
            SpannableStringBuilder b = new SpannableStringBuilder(String.valueOf(d.get(Calendar.DAY_OF_MONTH)));
            b.setSpan(new StyleSpan(Typeface.BOLD), 0, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            if (in) {
                b.append("\n");
                int a = b.length();
                b.append(ta.isEmpty() ? " " : ta);
                if (fl.indexOf('o') >= 0) b.append("○");
                else if (fl.indexOf('a') >= 0) b.append("●");
                b.setSpan(new RelativeSizeSpan(0.62f), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                b.setSpan(new ForegroundColorSpan(isToday ? 0xFF0F6B5C : 0xFFBFE5DA), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                SpannableStringBuilder dots = new SpannableStringBuilder();
                int n = 0;
                if (fl.indexOf('f') >= 0 && n++ < 3) dot(dots, isToday ? 0xFFC77700 : 0xFFFFD166);
                if (fl.indexOf('r') >= 0 && n++ < 3) dot(dots, isToday ? 0xFF2F6FDB : 0xFF9CC8FF);
                if (fl.indexOf('b') >= 0 && n++ < 3) dot(dots, isToday ? 0xFFC2367A : 0xFFFF9CCB);
                if (fl.indexOf('d') >= 0 && n++ < 3) dot(dots, isToday ? 0xFF0F6B5C : 0xFFFFFFFF);
                if (fl.indexOf('n') >= 0 && n++ < 3) dot(dots, isToday ? 0xFF9A7B00 : 0xFFFFE680);
                if (dots.length() > 0) {
                    b.append("\n");
                    int s = b.length();
                    b.append(dots);
                    b.setSpan(new RelativeSizeSpan(0.5f), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }
            }
            v.setTextViewText(CELLS[i], b);
            v.setTextColor(CELLS[i], !in ? 0xFF6FA597 : isToday ? 0xFF0F6B5C : hol ? 0xFFFFB4A8 : 0xFFFFFFFF);
            v.setInt(CELLS[i], "setBackgroundResource", isToday ? R.drawable.due_cal_today : 0);
            v.setOnClickPendingIntent(CELLS[i], DueWidget.open(c, 100 + i, "day:" + id));
            d.add(Calendar.DAY_OF_MONTH, 1);
        }
        v.setViewVisibility(R.id.wr5, lead + dim > 35 ? View.VISIBLE : View.GONE);
        JSONObject f = ft != null ? ft.optJSONObject(today) : null;
        String a = f != null ? f.optString("a", "") : "", b2 = f != null ? f.optString("b", "") : "";
        if (a.isEmpty()) a = new SimpleDateFormat("EEEE d MMMM", Locale.ENGLISH).format(now.getTime());
        v.setTextViewText(R.id.wc_foot, a);
        v.setTextViewText(R.id.wc_foot2, b2);
        v.setViewVisibility(R.id.wc_foot2, b2.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.wc_prev, nav(c, "PREV", 1));
        v.setOnClickPendingIntent(R.id.wc_next, nav(c, "NEXT", 2));
        v.setOnClickPendingIntent(R.id.wc_title, off == 0 ? DueWidget.open(c, 7, "cal") : nav(c, "TODAY", 3));
        v.setOnClickPendingIntent(R.id.wc_sub, off == 0 ? DueWidget.open(c, 7, "cal") : nav(c, "TODAY", 3));
        v.setOnClickPendingIntent(R.id.wc_foot, DueWidget.open(c, 8, "day:" + today));
        v.setOnClickPendingIntent(R.id.wc_foot2, DueWidget.open(c, 8, "day:" + today));
        return v;
    }

    private static PendingIntent nav(Context c, String what, int req) {
        Intent i = new Intent(c, DueCalWidget.class);
        i.setAction(ACT + what);
        return PendingIntent.getBroadcast(c, 300 + req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, DueCalWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c));
        } catch (Exception ignored) {}
    }
}
''')

write(os.path.join(JAVA, "DueNotesWidget.java"), r'''
package com.personaldiary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Pinned notes and checklists on the home screen, like sticky notes. Tap one to open it, + Note to write one. */
public class DueNotesWidget extends AppWidgetProvider {
    static final int[] ROWS = {R.id.wn0, R.id.wn1, R.id.wn2, R.id.wn3, R.id.wn4, R.id.wn5};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c, DueWidget.height(m, id)));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        try { m.updateAppWidget(id, build(c, DueWidget.height(m, id))); } catch (Exception ignored) {}
    }

    static RemoteViews build(Context c, int h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_notes_widget);
        JSONObject j;
        try { j = new JSONObject(c.getSharedPreferences("due_widget", Context.MODE_PRIVATE).getString("notes", "{}")); } catch (Exception e) { j = new JSONObject(); }
        JSONArray L = j.optJSONArray("list");
        int max = h <= 0 ? 4 : h < 170 ? 2 : h < 250 ? 3 : h < 330 ? 4 : 6, n = 0;
        v.setTextViewText(R.id.wn_title, j.optString("title", "📝 Notes"));
        for (int i = 0; i < ROWS.length; i++) {
            JSONObject o = L != null && i < L.length() && i < max ? L.optJSONObject(i) : null;
            if (o == null) { v.setViewVisibility(ROWS[i], View.GONE); continue; }
            SpannableStringBuilder b = new SpannableStringBuilder();
            int col = 0xFFB8A24A;
            try { String cs = o.optString("c", ""); if (!cs.isEmpty()) col = Color.parseColor(cs); } catch (Exception ignored) {}
            b.append("● ");
            b.setSpan(new ForegroundColorSpan(col), 0, 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            int a = b.length();
            b.append(o.optString("x", "Note"));
            b.setSpan(new StyleSpan(Typeface.BOLD), a, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            String s = o.optString("s", "");
            if (!s.isEmpty()) {
                b.append("\n");
                int k = b.length();
                b.append(s);
                b.setSpan(new RelativeSizeSpan(0.88f), k, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                b.setSpan(new ForegroundColorSpan(0xFF6B5A20), k, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            }
            v.setTextViewText(ROWS[i], b);
            v.setViewVisibility(ROWS[i], View.VISIBLE);
            v.setOnClickPendingIntent(ROWS[i], DueWidget.open(c, 200 + i, "note:" + o.optString("id", "")));
            n++;
        }
        int total = L == null ? 0 : L.length();
        String more = total > n ? "+" + (total - n) + " more · tap to see all" : j.optString("more", "");
        v.setTextViewText(R.id.wn_more, more);
        v.setViewVisibility(R.id.wn_more, more.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.wn_empty, j.optString("empty", "No notes yet. Tap + Note to write one."));
        v.setViewVisibility(R.id.wn_empty, n == 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.wn_root, DueWidget.open(c, 9, "notes"));
        v.setOnClickPendingIntent(R.id.wn_title, DueWidget.open(c, 9, "notes"));
        v.setOnClickPendingIntent(R.id.wn_more, DueWidget.open(c, 9, "notes"));
        v.setOnClickPendingIntent(R.id.wn_add, DueWidget.open(c, 10, "note:new"));
        return v;
    }

    public static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, DueNotesWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c, DueWidget.height(m, id)));
        } catch (Exception ignored) {}
    }
}
''')

write(os.path.join(JAVA, "DueCal.java"), r'''
package com.personaldiary.app;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/** The phone's calendars. A Google account's calendar on the phone is synced to Google Calendar by Android itself,
    so the app's dates put there show in the person's Google Calendar everywhere. Each event the app makes has a key:
    a later sync changes it in place or takes it out. Events the person made are never touched. */
public class DueCal {
    static final String PREFS = "due_cal";

    static String str(String s) { return s == null ? "" : s; }

    static JSONArray list(Context c) throws Exception {
        JSONArray out = new JSONArray();
        Cursor k = c.getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, new String[] {
            CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, CalendarContract.Calendars.ACCOUNT_NAME,
            CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.Calendars.CALENDAR_COLOR, CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL,
            CalendarContract.Calendars.VISIBLE }, null, null, null);
        try {
            while (k != null && k.moveToNext()) {
                JSONObject o = new JSONObject();
                o.put("id", k.getLong(0));
                o.put("name", str(k.getString(1)));
                o.put("account", str(k.getString(2)));
                o.put("type", str(k.getString(3)));
                o.put("color", String.format("#%06X", 0xFFFFFF & k.getInt(4)));
                o.put("write", k.getInt(5) >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR);
                o.put("visible", k.getInt(6) == 1);
                out.put(o);
            }
        } finally {
            if (k != null) k.close();
        }
        return out;
    }

    static long start(JSONObject e, boolean all) {
        String[] d = e.optString("d").split("-");
        Calendar k = Calendar.getInstance(all ? TimeZone.getTimeZone("UTC") : TimeZone.getDefault());
        k.clear();
        int y = Integer.parseInt(d[0]), m = Integer.parseInt(d[1]) - 1, day = Integer.parseInt(d[2]);
        if (all) k.set(y, m, day);
        else {
            String t = e.optString("tm", "00:00");
            k.set(y, m, day, Integer.parseInt(t.substring(0, 2)), Integer.parseInt(t.substring(3, 5)));
        }
        return k.getTimeInMillis();
    }

    static synchronized JSONObject sync(Context c, long cal, JSONArray evs) throws Exception {
        ContentResolver cr = c.getContentResolver();
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONObject map = new JSONObject(p.getString("map", "{}"));
        long old = p.getLong("cal", -1L);
        int add = 0, upd = 0, del = 0;
        /* another calendar was chosen (or sync turned off): the app's events leave the old one */
        if (old != -1L && old != cal) {
            for (Iterator<String> it = map.keys(); it.hasNext(); ) {
                JSONArray m = map.optJSONArray(it.next());
                if (m != null) del += cr.delete(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, m.getLong(0)), null, null);
            }
            map = new JSONObject();
        }
        Set<String> seen = new HashSet<>();
        for (int i = 0; cal >= 0 && evs != null && i < evs.length(); i++) {
            JSONObject e = evs.optJSONObject(i);
            if (e == null) continue;
            String key = e.optString("k");
            if (key.isEmpty() || !seen.add(key)) continue;
            String h = Integer.toHexString(e.toString().hashCode());
            JSONArray m = map.optJSONArray(key);
            if (m != null && h.equals(m.optString(1))) continue;
            boolean all = e.optBoolean("all", true) || e.optString("tm").length() != 5;
            long s = start(e, all), end = s + (all ? 86400000L : Math.max(5, e.optInt("dur", 30)) * 60000L);
            ContentValues v = new ContentValues();
            v.put(CalendarContract.Events.CALENDAR_ID, cal);
            v.put(CalendarContract.Events.TITLE, e.optString("t"));
            v.put(CalendarContract.Events.DESCRIPTION, e.optString("desc"));
            v.put(CalendarContract.Events.EVENT_LOCATION, e.optString("loc"));
            v.put(CalendarContract.Events.DTSTART, s);
            v.put(CalendarContract.Events.DTEND, end);
            v.put(CalendarContract.Events.ALL_DAY, all ? 1 : 0);
            v.put(CalendarContract.Events.EVENT_TIMEZONE, all ? "UTC" : TimeZone.getDefault().getID());
            v.put(CalendarContract.Events.HAS_ALARM, 0);
            long id = -1L;
            if (m != null && cr.update(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, m.getLong(0)), v, null, null) > 0) {
                id = m.getLong(0);
                upd++;
            }
            if (id < 0) {
                Uri u = cr.insert(CalendarContract.Events.CONTENT_URI, v);
                if (u == null) continue;
                id = ContentUris.parseId(u);
                add++;
            }
            map.put(key, new JSONArray().put(id).put(h));
        }
        List<String> gone = new ArrayList<>();
        for (Iterator<String> it = map.keys(); it.hasNext(); ) {
            String k = it.next();
            if (!seen.contains(k)) gone.add(k);
        }
        for (String k : gone) {
            JSONArray m = map.optJSONArray(k);
            if (m != null) del += cr.delete(ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, m.getLong(0)), null, null);
            map.remove(k);
        }
        p.edit().putString("map", map.toString()).putLong("cal", cal).apply();
        JSONObject r = new JSONObject();
        r.put("added", add);
        r.put("changed", upd);
        r.put("removed", del);
        r.put("total", map.length());
        return r;
    }

    /** Events in the phone's calendars, without the ones the app put there itself. */
    static JSONArray read(Context c, long from, long to, JSONArray only) throws Exception {
        Set<Long> mine = new HashSet<>(), cals = new HashSet<>();
        JSONObject map = new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("map", "{}"));
        for (Iterator<String> it = map.keys(); it.hasNext(); ) {
            JSONArray m = map.optJSONArray(it.next());
            if (m != null) mine.add(m.getLong(0));
        }
        for (int i = 0; only != null && i < only.length(); i++) cals.add(only.optLong(i));
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, from);
        ContentUris.appendId(b, to);
        JSONArray out = new JSONArray();
        Cursor k = c.getContentResolver().query(b.build(), new String[] { CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.TITLE,
            CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.CALENDAR_ID,
            CalendarContract.Instances.EVENT_LOCATION }, null, null, CalendarContract.Instances.BEGIN + " ASC");
        try {
            while (k != null && k.moveToNext() && out.length() < 600) {
                if (mine.contains(k.getLong(0))) continue;
                if (!cals.isEmpty() && !cals.contains(k.getLong(5))) continue;
                JSONObject o = new JSONObject();
                o.put("id", k.getLong(0));
                o.put("t", str(k.getString(1)));
                o.put("b", k.getLong(2));
                o.put("e", k.getLong(3));
                o.put("all", k.getInt(4) == 1);
                o.put("cal", k.getLong(5));
                o.put("loc", str(k.getString(6)));
                out.put(o);
            }
        } finally {
            if (k != null) k.close();
        }
        return out;
    }
}
''')

write(os.path.join(JAVA, "DuePanchWidget.java"), r'''
package com.personaldiary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;

/** Today's Tamil date, tithi, star, Rahu kalam and Yamagandam. Two weeks are written ahead, so it turns at midnight. */
public class DuePanchWidget extends AppWidgetProvider {
    static final String[] KEYS = {"a", "g", "t", "s", "r", "y", "e"};
    static final int[] IDS = {R.id.wp_a, R.id.wp_g, R.id.wp_t, R.id.wp_s, R.id.wp_r, R.id.wp_y, R.id.wp_e};

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_panch_widget);
        String today = DueCalWidget.iso(Calendar.getInstance());
        JSONObject d = null;
        try {
            JSONObject days = new JSONObject(c.getSharedPreferences("due_widget", Context.MODE_PRIVATE).getString("panch", "{}")).optJSONObject("d");
            if (days != null) d = days.optJSONObject(today);
        } catch (Exception ignored) {}
        for (int i = 0; i < IDS.length; i++) {
            String s = d != null ? d.optString(KEYS[i], "") : i == 0 ? "Panchangam" : i == 1 ? "Open the app once to fill this in" : "";
            v.setTextViewText(IDS[i], s);
            v.setViewVisibility(IDS[i], s.isEmpty() ? View.GONE : View.VISIBLE);
        }
        v.setOnClickPendingIntent(R.id.wp_root, DueWidget.open(c, 12, "day:" + today));
        return v;
    }

    public static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, DuePanchWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c));
        } catch (Exception ignored) {}
    }
}
''')

write(os.path.join(JAVA, "DueAheadWidget.java"), r'''
package com.personaldiary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Money ahead: the balance expected in 60 days, the lowest point, and family messages waiting. */
public class DueAheadWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c));
    }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_ahead_widget);
        JSONObject d;
        try { d = new JSONObject(c.getSharedPreferences("due_widget", Context.MODE_PRIVATE).getString("ahead", "{}")); } catch (Exception e) { d = new JSONObject(); }
        String end = d.optString("end", ""), risk = d.optString("risk", "ok"), nu = d.optString("nu", "");
        v.setTextViewText(R.id.wa_t, d.optString("lbl", "MONEY AHEAD"));
        v.setTextViewText(R.id.wa_v, end.isEmpty() ? "Open the app once" : end);
        v.setTextViewText(R.id.wa_l, d.optString("low", ""));
        v.setTextColor(R.id.wa_l, "neg".equals(risk) ? 0xFFFF9C8A : "low".equals(risk) ? 0xFFFFD98A : 0xFFCDEEE4);
        v.setTextViewText(R.id.wa_n, nu);
        v.setViewVisibility(R.id.wa_n, nu.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.wa_root, DueWidget.open(c, 14, nu.isEmpty() ? "ahead" : "nudges"));
        return v;
    }

    public static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, DueAheadWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c));
        } catch (Exception ignored) {}
    }
}
''')

write(os.path.join(JAVA, "DueQuickWidget.java"), r'''
package com.personaldiary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** The smallest widget: one tap opens Add expense. */
public class DueQuickWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.due_quick_widget);
            v.setOnClickPendingIntent(R.id.wq_root, DueWidget.open(c, 11, "out"));
            m.updateAppWidget(id, v);
        }
    }
}
''')

write(os.path.join(JAVA, "DueNotifListener.java"), r'''
package com.personaldiary.app;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Keeps notifications that look like payments (bank apps, Gmail, Outlook, SMS) for the app to review. */
public class DueNotifListener extends NotificationListenerService {
    static final String PREFS = "due_notifs";
    private static final Pattern MONEY = Pattern.compile(
        "(?i)(inr|rs\\.?|\\u20B9|qar|qr|usd|aed|sar|\\$|\\u0631\\.?\\s?\\u0642)\\s?[0-9][0-9,]*(\\.[0-9]+)?|[0-9][0-9,]*(\\.[0-9]+)?\\s?(inr|qar|qr|rs|\\u0631\\.?\\s?\\u0642|\\u0631\\u064A\\u0627\\u0644)");
    private static final Pattern BANKY = Pattern.compile(
        "(?i)bank|alert|transaction|txn|card|a/c|account|credit|debit|upi|imps|neft|sms service|payment|purchase|\\u0628\\u0637\\u0627\\u0642\\u0629|\\u062D\\u0633\\u0627\\u0628");
    private static final java.util.Set<String> MAIL = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.google.android.gm", "com.microsoft.office.outlook", "com.samsung.android.email.provider", "com.yahoo.mobile.client.android.mail",
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "com.truecaller"));
    private static final Pattern WORDS = Pattern.compile(
        "(?i)debited|credited|debit|credit|spent|paid|payment|purchase|received|withdrawn|withdrawal|transaction|txn|charged|refund|deducted|transferred|sent|used|approved|\\u0634\\u0631\\u0627\\u0621|\\u062E\\u0635\\u0645|\\u0625\\u064A\\u062F\\u0627\\u0639|\\u0633\\u062D\\u0628");
    private static final Pattern PROMO = Pattern.compile("(?i)get up to|\\boffers?\\b|coupon|% off|\\bwin\\b|limited time|hurry|claim now|scratch card|recharge now|shop now");

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        try { if (sbn != null && getPackageName().equals(sbn.getPackageName())) DuePopup.drop(this, "own:" + sbn.getTag() + ":" + sbn.getId()); } catch (Exception ignored) {}
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            if (sbn == null) return;
            if (getPackageName().equals(sbn.getPackageName())) { DuePopup.own(this, sbn); return; }
            if (chatLike(sbn.getPackageName())) return;
            Notification n = sbn.getNotification();
            if (n == null || n.extras == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            Bundle e = n.extras;
            String title = str(e.getCharSequence(Notification.EXTRA_TITLE));
            String text = str(e.getCharSequence(Notification.EXTRA_BIG_TEXT));
            if (text.isEmpty()) text = str(e.getCharSequence(Notification.EXTRA_TEXT));
            CharSequence[] lines = e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (text.isEmpty() && lines != null) {
                StringBuilder b = new StringBuilder();
                for (CharSequence l : lines) if (l != null) b.append(l).append(". ");
                text = b.toString();
            }
            String sub = str(e.getCharSequence(Notification.EXTRA_SUB_TEXT));
            String all = (title + ". " + text + (sub.isEmpty() ? "" : ". " + sub)).trim();
            if (all.length() > 1500) all = all.substring(0, 1500);
            String pkg = sbn.getPackageName();
            if (!readApp(this, pkg)) {
                if (MONEY.matcher(all).find() && (WORDS.matcher(all).find() || BANKY.matcher(all).find())) skipped(this, pkg, label(pkg));
                return;
            }
            if (SMSAPP.contains(pkg) && smsPerson(title, text)) return;
            boolean mail = MAIL.contains(pkg), money = MONEY.matcher(all).find(), words = WORDS.matcher(all).find(), bank = BANKY.matcher(all).find();
            boolean wallet = DuePay.WALLETS.contains(pkg), payapp = DuePay.PAYAPPS.contains(pkg);
            if (!mail && !money && !bank) return;
            String why;
            if (DuePay.otpMsg(all)) why = "code";
            else if (payapp && PROMO.matcher(all).find() && !wallet) why = "promo";
            else if (money && !wallet && DuePay.notPay(all) != null) why = "not:" + DuePay.notPay(all);
            else if (money && (words || bank || wallet)) why = "kept";
            else if (mail && bank) why = "noamt";
            else why = money ? "nowords" : "noamt0";
            String app = label(pkg);
            log(this, pkg, app, all, sbn.getPostTime(), why);
            if (why.equals("kept") || why.equals("noamt")) {
                String id = pkg + ":" + Integer.toHexString(all.hashCode());
                save(this, pkg, app, all, sbn.getPostTime());
                /* only new alerts ask: one the bank app shows again a day later is kept for the app, without a pop-up */
                if (why.equals("kept") && System.currentTimeMillis() - sbn.getPostTime() < 24L * 3600000L) DuePay.pop(this, id, app, all, pkg, title);
                DueNativePlugin.payEvent("", "new");
            }
        } catch (Exception ignored) {}
    }

    /* Chat and social apps: a friend's message about money is not a payment, so these are never read
       unless the person turns one back on. Telegram copies (Telegram X, Plus, Nekogram) count as Telegram. */
    static final java.util.Set<String> CHAT = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.whatsapp", "com.whatsapp.w4b", "org.thoughtcrime.securesms", "com.facebook.orca", "com.facebook.mlite", "com.facebook.katana",
        "com.facebook.lite", "com.instagram.android", "com.instagram.barcelona", "com.snapchat.android", "com.viber.voip", "com.imo.android.imoim",
        "im.thebot.messenger", "com.skype.raider", "com.microsoft.teams", "com.Slack", "com.discord", "com.twitter.android", "com.tencent.mm",
        "jp.naver.line.android", "com.google.android.apps.dynamite", "com.linkedin.android", "com.google.android.youtube"));
    private static final Pattern CHAT_LABEL = Pattern.compile(
        "(?i).*telegram.*|whatsapp( business)?|signal|messenger|instagram|facebook|snapchat|viber|imo|botim|skype|(microsoft )?teams|slack|discord|wechat|line|google chat|linkedin|threads|youtube|nekogram|plus messenger");

    static boolean chatLike(String pkg) {
        String l = pkg.toLowerCase(java.util.Locale.ROOT);
        return CHAT.contains(pkg) || l.contains("telegram") || l.contains("challegram") || l.contains("nekogram") || l.contains("cherrygram");
    }

    /* Only payment sources are read: bank apps, wallets and payment apps, email apps and SMS from banks.
       Telegram, WhatsApp and other chat apps, and every other app, are never read. */
    static final java.util.Set<String> EMAIL = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.google.android.gm", "com.microsoft.office.outlook", "com.samsung.android.email.provider", "com.yahoo.mobile.client.android.mail"));
    static final java.util.Set<String> SMSAPP = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "com.truecaller"));
    private static final Pattern PAYPKG = Pattern.compile(
        "(?i)bank|banking|wallet|upi|yono|sbi|hdfc|icici|imobile|axis|kotak|fedmobile|federal|canara|iob|indianbank|pnb|baroda|unionbank|idfc|indusind|yesbank|rbl|kvb|karurvysya|southindian|dhanlaxmi|aubank|equitas|ujjivan|"
        + "qnb|cbq|dohabank|dukhan|qiib|alrayan|rayan|hsbc|ahli|masraf|mashreq|emiratesnbd|adcb|citi|amex|americanexpress|stanchart|creditcard|onecard|exchange|remit|westernunion|lulumoney|paytm|phonepe|mobikwik|freecharge|bhim|"
        + "(^|[._])[a-z]*pay[a-z]*($|[._])|(^|[._])qib([._]|$)|masrafalrayan|lulu|transferwise|revolut|alansari|alfardan|alzaman");
    /* who sent an SMS: a bank's sender name, or a person */
    private static final Pattern BANKISH = Pattern.compile("(?i)bank|bnk|card|pay|upi|wallet|exchange|remit|sbi|hdfc|icici|axis|kotak|qnb|cbq|qiib|hsbc|ahli|dukhan|rayan|doha|amex|citi");
    private static final Pattern BANKMARK = Pattern.compile(
        "(?i)(a/c|acct|account|card)\\s*(no\\.?)?\\s*(ending\\s*(in|with)?\\s*)?(x+|\\*+|\\u2022+)?\\s*[0-9]{3,6}\\b|avl\\.?\\s*bal|available\\s+(bal|balance|limit)|debited\\s+from|credited\\s+to\\s+(your\\s+)?a|upi\\s*ref|ref\\.?\\s*no|txn\\s*(id|no)|imps|neft|rtgs|\\bbank\\b");

    static boolean readApp(Context c, String pkg) {
        if (pkg == null || pkg.isEmpty() || chatLike(pkg)) return false;
        SharedPreferences p = c.getSharedPreferences(DuePay.PREFS, Context.MODE_PRIVATE);
        String k = "," + pkg + ",";
        if (("," + p.getString("ign", "") + ",").contains(k)) return false;
        if (("," + p.getString("allow", "") + ",").contains(k)) return true;
        return EMAIL.contains(pkg) || SMSAPP.contains(pkg) || DuePay.PAYAPPS.contains(pkg) || PAYPKG.matcher(pkg).find();
    }

    /** An SMS from a person (a saved contact, or a phone number with no bank details) is not read. */
    static boolean smsPerson(String from, String text) {
        String t = from == null ? "" : from.trim();
        if (BANKISH.matcher(t).find()) return false;
        if (t.matches("[A-Za-z]{2}-[A-Za-z0-9]{3,9}(-[A-Za-z])?")) return false;
        if (t.isEmpty() || t.matches("\\+?[0-9 ()-]{6,}")) return !BANKMARK.matcher(text == null ? "" : text).find();
        if (t.matches(".*\\s.*") && t.matches(".*[a-z].*")) return true;
        return t.matches("[A-Z][a-z]+");
    }

    /** Apps that showed an amount but aren't read: only the app's name is kept, so you can choose to read it. */
    private static synchronized void skipped(Context c, String pkg, String app) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("skipped", "[]")), out = new JSONArray();
            for (int i = 0; i < a.length(); i++) if (!pkg.equals(a.getJSONObject(i).optString("pkg"))) out.put(a.getJSONObject(i));
            JSONObject o = new JSONObject();
            o.put("pkg", pkg);
            o.put("app", app);
            o.put("t", String.valueOf(System.currentTimeMillis()));
            out.put(o);
            JSONArray keep = new JSONArray();
            for (int i = Math.max(0, out.length() - 20); i < out.length(); i++) keep.put(out.get(i));
            p.edit().putString("skipped", keep.toString()).apply();
        } catch (Exception e) {}
    }

    static String getSkipped(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("skipped", "[]");
    }

    /** Forgets what was kept from apps that are no longer read: waiting alerts, the list of last messages and their questions. */
    static synchronized void purge(Context c) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray q = new JSONArray(p.getString("q", "[]")), q2 = new JSONArray();
            for (int i = 0; i < q.length(); i++) {
                JSONObject o = q.getJSONObject(i);
                if (readApp(c, o.optString("pkg", o.optString("id").split(":")[0]))) q2.put(o);
            }
            JSONArray l = new JSONArray(p.getString("log", "[]")), l2 = new JSONArray();
            for (int i = 0; i < l.length(); i++) {
                JSONObject o = l.getJSONObject(i);
                String pk = o.optString("pkg", "");
                if (pk.isEmpty() ? !CHAT_LABEL.matcher(o.optString("app", "")).matches() : readApp(c, pk)) l2.put(o);
            }
            p.edit().putString("q", q2.toString()).putString("log", l2.toString()).apply();
        } catch (Exception e) {}
        DuePay.drop(c);
    }

    @Override
    public void onListenerConnected() {
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong("conn", System.currentTimeMillis()).apply();
        DuePopup.resume(this);
    }

    @Override
    public void onListenerDisconnected() {
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong("disc", System.currentTimeMillis()).apply();
        try {
            if (android.os.Build.VERSION.SDK_INT >= 24)
                requestRebind(new android.content.ComponentName(this, DueNotifListener.class));
        } catch (Exception ignored) {}
    }

    /** The last 40 notifications that looked money-related, with what happened to each. Stays on the phone. */
    private static synchronized void log(Context c, String pkg, String app, String body, long time, String why) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("log", "[]"));
            JSONObject o = new JSONObject();
            o.put("app", app);
            o.put("pkg", pkg);
            o.put("body", body.length() > 220 ? body.substring(0, 220) : body);
            o.put("time", String.valueOf(time));
            o.put("why", why);
            a.put(o);
            JSONArray out = new JSONArray();
            for (int i = Math.max(0, a.length() - 40); i < a.length(); i++) out.put(a.get(i));
            p.edit().putString("log", out.toString()).putLong("seen", time).apply();
        } catch (Exception ignored) {}
    }

    static String getLog(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("log", "[]");
    }

    static long getLong(Context c, String k) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(k, 0);
    }

    private static String str(CharSequence c) {
        return c == null ? "" : c.toString().trim();
    }

    private String label(String pkg) {
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            return String.valueOf(pm.getApplicationLabel(ai));
        } catch (Exception e) {
            return pkg;
        }
    }

    private static synchronized void save(Context c, String pkg, String app, String body, long time) throws Exception {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONArray a = new JSONArray(p.getString("q", "[]"));
        String id = pkg + ":" + Integer.toHexString(body.hashCode());
        for (int i = 0; i < a.length(); i++) {
            if (id.equals(a.getJSONObject(i).optString("id"))) return;
        }
        JSONObject o = new JSONObject();
        o.put("id", id);
        o.put("pkg", pkg);
        o.put("app", app);
        o.put("body", body);
        o.put("time", String.valueOf(time));
        a.put(o);
        JSONArray out = new JSONArray();
        for (int i = Math.max(0, a.length() - 100); i < a.length(); i++) out.put(a.get(i));
        p.edit().putString("q", out.toString()).apply();
    }

    /** Returns everything kept so far and clears the list. */
    static synchronized String take(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String s = p.getString("q", "[]");
        p.edit().putString("q", "[]").apply();
        return s;
    }
}
''')


write(os.path.join(JAVA, "DuePay.java"), r'''
package com.personaldiary.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Asks about each payment the app finds: a notification with Add and Skip. Answers wait here until the app reads them. */
public class DuePay {
    /** A one-time-code message, not a payment. Lines that only warn ("never share your OTP") don't count. A line that names
     *  a code next to the word (123456 is your OTP, OTP: 4821) makes it a code; a mention with no code is a code unless money
     *  already moved (debited, spent, used for...). Same rule as isOtpMsg in the app. */
    static final Pattern OTPW = Pattern.compile("(?i)\\botps?\\b|one[- .]?time[- ]?(?:pass(?:word|code)|pin)\\b|verification code|passcode");
    static final Pattern OTPWARN = Pattern.compile("(?i)\\b(?:never|not|no one|nobody|beware|fraud|fraudsters|scam|caution|disclose|confidential|secret|safe|asks?|asking|requests?)\\b|n't\\b");
    static final String OTPN = "(?<![\\w.,/:-]|\\d\\s)\\d{4,8}(?![\\d.,/:-]?\\d|\\s\\d)";
    static final Pattern OTPCODE = Pattern.compile("(?i)\\b(?:otps?|password|passcode|code)\\b[^\\d\\n]{0,25}?" + OTPN + "|" + OTPN
        + "[^\\d\\n]{0,25}?\\b(?:otps?|one[- .]?time|password|passcode|code)\\b|\\bis\\s*:?\\s*" + OTPN);
    static final Pattern OTPPHONE = Pattern.compile("(?i)\\b(?:call|dial|sms|contact|helpline|phone|whatsapp|toll[- ]?free|customer care)\\b[^\\d\\n]{0,15}[\\d\\s+()-]{4,}");
    static final Pattern OTPBARE = Pattern.compile("\\s*\\d{4,8}\\s*");
    static final Pattern LATER = Pattern.compile("(?i)\\b(?:will|to|would|shall|can|may|might|could)\\s+(?:not\\s+|also\\s+|then\\s+|only\\s+)?(?:be|get)\\s+(?:auto[- ]?)?(?:debited|credited|deducted|transferred|paid|spent|withdrawn|used|charged|approved)\\b");
    static final Pattern DONE = Pattern.compile("(?i)\\b(?:debited|credited|spent|withdrawn|deducted|transferred|paid|charged|was used|has been used|used (?:for|at)|(?:is|was|has been) approved)\\b|\\b(?:debit|received)\\s+(?:of\\s+)?(?:INR|Rs\\.?|QAR|QR|USD|AED|\\u20B9)");
    static boolean otpMsg(String s) {
        if (s == null || !OTPW.matcher(s).find()) return false;
        /* a line counts when it names a code (next to the word, after "is", or alone on the next line) or isn't a warning;
           phone numbers after "call", "SMS" and the like are not codes */
        String[] P = s.split("(?<=[.!?;])\\s+|\\n+");
        boolean live = false, code = false;
        for (int i = 0; i < P.length; i++) {
            if (!OTPW.matcher(P[i]).find()) continue;
            String y = OTPPHONE.matcher(P[i]).replaceAll(" ");
            boolean c = OTPCODE.matcher(y).find() || (i + 1 < P.length && OTPBARE.matcher(P[i + 1]).matches());
            if (OTPWARN.matcher(y).find() && !c) continue;
            live = true;
            if (c) code = true;
        }
        if (!live) return false;
        if (code) return true;
        return !DONE.matcher(LATER.matcher(s).replaceAll(" ")).find();
    }

    /** Why a message is not a payment, or null when it is one. Same rule as v51why in the app (keep the two in step). */
    static final Pattern NP_NOISE = Pattern.compile("(?i)\\b(?:(?:your\\s+)?(?:request|application|complaint|query)\\s+(?:has\\s+been\\s+|is\\s+)?(?:received|registered|accepted)|we\\s+have\\s+received\\s+your\\s+(?:request|application|query)|successfully\\s+(?:registered|activated|linked|updated|logged|verified|subscribed|enrolled)|password\\s+(?:changed|reset)|payment\\s+reminder|if\\s+you\\s+have\\s+(?:already\\s+)?paid|please\\s+ignore\\s+if\\s+(?:already\\s+)?paid)\\b");
    static final Pattern NP_LATER = Pattern.compile("(?i)\\b(?:will|shall|would|to|can|may|might|could)\\s+(?:not\\s+|also\\s+|then\\s+|only\\s+|soon\\s+)?(?:be|get)\\s+(?:auto[- ]?)?(?:debited|credited|deducted|charged|paid|presented|transferred|spent|withdrawn|used)\\b");
    static final Pattern NP_DONE = Pattern.compile("(?i)\\b(?:debited|credited|spent|spends|paid|sent|received|withdrawn|withdrawal|wdl|transferred|deposited|deducted|charged|refunded|reversed|was\\s+used|has\\s+been\\s+used|used\\s+(?:for|at)|purchased?\\s+(?:of|at|for|transaction|inr|qar|rs|₹)|txn\\s+(?:of|at|for|inr|qar|rs|amt|amount)|transaction\\s+of|(?:debit|credit)\\s+(?:of|by|for|inr|rs\\.?|qar|qr|₹)|(?:dr|cr)\\.?\\s+(?:to|from|in|on|a/c)|payment\\s+(?:of|to|for|successful|received|made|done|completed)|successful(?:ly)?|(?:is|was|has\\s+been)\\s+approved|thank\\s+you\\s+for\\s+using|using\\s+your\\s+(?:\\w+\\s+)?(?:card|a/c|account)|with\\s+(?:visa|mastercard|master\\s+card|amex|rupay|debit\\s+card|credit\\s+card)\\b)\\b|استخدام|مدين|حوالة|شراء|خصم|سحب|إيداع|ايداع|تحويل|تم\\s+الدفع");
    static final Pattern NP_FUT = Pattern.compile("(?i)\\b(?:is\\s+due|due\\s+(?:on|by|date)|payment\\s+due|(?:minimum|total)\\s+(?:amount\\s+)?due|bill\\s+(?:is\\s+|has\\s+been\\s+)?generated|statement\\s+(?:is|has\\s+been)\\s+(?:generated|ready)|scheduled\\s+(?:for|on)|upcoming\\s+(?:payment|debit|emi)|auto[- ]?debit\\s+(?:on|scheduled|due)|(?:e-?)?mandate\\s+(?:has\\s+been\\s+|is\\s+)?(?:registered|created|set\\s+up|approved)|standing\\s+instruction|request\\s+to\\s+pay|collect\\s+request|has\\s+requested|requested\\s+(?:money|inr|rs|qar|₹))");
    static final Pattern NP_FAIL = Pattern.compile("(?i)\\b(?:failed|declined|unsuccessful|could\\s+not\\s+be\\s+(?:processed|completed)|was\\s+not\\s+(?:processed|successful|completed)|rejected|insufficient\\s+(?:funds|balance))\\b");
    static final Pattern NP_BACK = Pattern.compile("(?i)\\b(?:has|have)\\s+been\\s+(?:refunded|reversed|credited)\\b|\\b(?:was|is)\\s+(?:refunded|reversed)\\b|\\brefund(?:ed)?\\s+(?:of|for)\\b(?:[^.]|\\.\\d){0,60}\\b(?:credited|processed)\\b|\\bcredited\\s+back\\b");
    static final Pattern NP_PROMO = Pattern.compile("(?i)\\b(?:offers?|cashback\\s+(?:of\\s+)?up\\s?to|up\\s?to\\s+\\d+\\s?%|pre-?approved|you\\s+are\\s+eligible|eligible\\s+for|apply\\s+now|avail\\s+(?:now|a|an|the|this)|limited\\s+(?:period|time)|hurry|congratulations|exclusive|discount|\\d+\\s?%\\s+off|flat\\s+\\d+|coupon|voucher|t&c|tnc|unsubscribe|terms\\s+(?:and|&)\\s+conditions\\s+apply|win\\s+(?:a|up)|lucky\\s+draw|reward\\s+points?\\s+(?:worth|expir)|upgrade\\s+(?:your|now)|instant\\s+loan|personal\\s+loan\\s+of|credit\\s+limit\\s+(?:increase|enhance))\\b");
    static final Pattern NP_REF = Pattern.compile("(?i)\\b(?:a/c|acct|account|card|ac)\\b(?:[^.]|\\.\\s){0,24}?(?:no\\.?\\s*|ending\\s+(?:with|in)\\s*|ending\\s*)?(?:x+|\\*+)?\\d{3,6}\\b|\\b(?:upi|imps|neft|rtgs|utr|ref(?:erence)?\\s*(?:no|number|#)|txn\\s*id|transaction\\s+id)\\b");
    static final Pattern NP_INFO = Pattern.compile("(?i)\\b(?:(?:available|avl\\.?|avail\\.?|ledger|closing|current)\\s+bal(?:ance)?|balance\\s+(?:in|of|is|enquiry)|login|logged\\s+in|sign[- ]?in|password|kyc|e-?statement|account\\s+statement|statement\\s+for|card\\s+(?:has\\s+been\\s+|is\\s+)?(?:activated|blocked|dispatched|delivered|unblocked)|cheque\\s+book|service\\s+request|nominee|mobile\\s+number\\s+(?:updated|changed|registered))\\b");
    static String notPay(String raw) {
        if (raw == null) return "empty";
        String s = raw.replaceAll("\\s+", " ").trim();
        if (s.isEmpty()) return "empty";
        if (otpMsg(raw)) return "code";
        String c = NP_NOISE.matcher(s).replaceAll(" ");
        boolean done = NP_DONE.matcher(NP_LATER.matcher(c).replaceAll(" ")).find();
        if (NP_FAIL.matcher(c).find() && !NP_BACK.matcher(c).find()) return "failed";
        if (!done) {
            if (NP_FUT.matcher(c).find()) return "reminder";
            if (NP_PROMO.matcher(c).find()) return "promo";
            if (NP_INFO.matcher(c).find()) return "notice";
            return "nopay";
        }
        if (NP_PROMO.matcher(c).find() && !NP_REF.matcher(c).find()) return "promo";
        return null;
    }

    static final String PREFS = "due_pay";
    static final String CH = "pd_pay2";
    static final String CH_ALERTS = "pd_alerts";

    /** Channels that pop up on the screen. A channel's importance can't be raised once made, so the old "pd_pay" is replaced. */
    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Payment confirmations", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Pops up for each payment the app finds, so you can add or skip it");
                ch.enableVibration(true);
                ch.setVibrationPattern(new long[]{0, 250, 120, 250});
                ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PRIVATE);
                ch.setShowBadge(true);
                nm.createNotificationChannel(ch);
            }
            if (nm.getNotificationChannel(CH_ALERTS) == null) {
                NotificationChannel ch = new NotificationChannel(CH_ALERTS, "Dues and alerts", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Pops up for bills and dues, expiring documents and budget warnings");
                ch.enableVibration(true);
                ch.setVibrationPattern(new long[]{0, 250, 120, 250});
                ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PRIVATE);
                ch.setShowBadge(true);
                nm.createNotificationChannel(ch);
            }
            if (nm.getNotificationChannel("pd_pay") != null) nm.deleteNotificationChannel("pd_pay");
        } catch (Exception ignored) {}
    }

    /** Whether notifications are on, and whether each channel can pop up (importance high). */
    static JSONObject popState(Context c) {
        JSONObject r = new JSONObject();
        try {
            channels(c);
            r.put("on", NotificationManagerCompat.from(c).areNotificationsEnabled());
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
                r.put("ovl", DuePopup.allowed(c));
                r.put("ovlOn", DuePopup.wanted(c));
                for (String id : new String[]{CH, CH_ALERTS, "pd_daily"}) {
                    NotificationChannel ch = nm.getNotificationChannel(id);
                    r.put(id, ch == null ? -1 : ch.getImportance());
                }
            } else {
                r.put(CH, 4); r.put(CH_ALERTS, 4);
                r.put("ovl", DuePopup.allowed(c));
                r.put("ovlOn", DuePopup.wanted(c));
            }
        } catch (Exception ignored) {}
        return r;
    }
    static final Set<String> WALLETS = new HashSet<>(Arrays.asList(
        "com.google.android.apps.walletnfcrel", "com.samsung.android.spay", "com.samsung.android.samsungpay.gear"));
    static final Set<String> PAYAPPS = new HashSet<>(Arrays.asList(
        "com.google.android.apps.walletnfcrel", "com.google.android.apps.nbu.paisa.user", "com.samsung.android.spay",
        "com.samsung.android.samsungpay.gear", "com.phonepe.app", "net.one97.paytm", "in.org.npci.upiapp",
        "com.dreamplug.androidapp", "com.mobikwik_new", "com.freecharge.android"));
    private static final Pattern AMT = Pattern.compile(
        "(?i)(INR|Rs\\.?|\\u20B9|QAR|QR|USD|AED|SAR|\\$)\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)|([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(INR|QAR|QR|Rs)\\b");
    private static final Pattern BALW = Pattern.compile("(?i)(bal|balance|limit|avl|avail|available|outstanding|total due|min due)[\\s.:\\-]*(is|of|:)?\\s*$");
    private static final Pattern CRED = Pattern.compile("(?i)credited|received|deposited|refund|cashback|reversed|added to your");
    /* A card bill paid from a bank account is a transfer, not spending. Both the bank's message and the card's "payment received" count. */
    private static final Pattern CC_YES = Pattern.compile("(?i)credit\\s*card|\\bcc\\b|card\\s*(bill|a/c|account)|\\bcred\\b");
    private static final Pattern CC_SURE = Pattern.compile("(?i)payment\\s+(of\\s+\\S+\\s*[0-9,.]+\\s+)?(has\\s+been\\s+|is\\s+)?received|thank\\s+you\\s+for\\s+(your\\s+|the\\s+)?payment|towards\\s+(your\\s+)?([\\w&]+\\s+){0,3}credit\\s*card|credited\\s+to\\s+(your\\s+)?([\\w&]+\\s+){0,3}(credit\\s*)?card|(paid|transferred)\\s+to\\s+(your\\s+)?([\\w&]+\\s+){0,3}credit\\s*card|credit\\s*card\\s+(bill\\s+)?payment\\s+(of|for)|\\bto\\s+cred\\b");
    private static final Pattern CC_PAY = Pattern.compile("(?i)payment|repayment|\\bpaid\\b|settle|transferred to|thank you for");
    private static final Pattern CC_NO = Pattern.compile("(?i)\\bspent\\b|purchase|used\\s+(for|at)|\\bpos\\b|withdraw|\\bdue\\b|minimum amount|statement|outstanding|reminder|\\bemi\\b");
    private static final Pattern CC_HARD = Pattern.compile("(?i)declined|failed|unsuccessful|will be|reversed|refund|please pay|pay by|is due");
    private static final Pattern CC_AT = Pattern.compile("\\bat\\s+[A-Z][A-Za-z]");
    private static final Pattern CC_CARD = Pattern.compile("(?i)card\\s*(no\\.?\\s*)?(ending\\s*(in|with)?\\s*)?(x+|\\*+|\\u2022+)?\\s*([0-9]{4})\\b");

    static boolean cardBill(String s) {
        if (!CC_YES.matcher(s).find() || CC_HARD.matcher(s).find()) return false;
        return CC_SURE.matcher(s).find() || (CC_PAY.matcher(s).find() && !CC_NO.matcher(s).find() && !CC_AT.matcher(s).find());
    }

    /* "Ravi paid you" is money in; these settle it before the weaker words do */
    private static final Pattern IN_SURE = Pattern.compile("(?i)paid you|sent you|received from|you received|you've received|credited to your|added to your|refund|cashback");
    private static final Pattern OUT_SURE = Pattern.compile("(?i)you paid|you sent|paid to|sent to|payment to|debited|deducted|spent|withdrawn");
    private static final Pattern DEB = Pattern.compile("(?i)debited|spent|purchase|withdrawn|withdrawal|paid|payment|sent|deducted|charged|used|txn|transaction");
    private static final Pattern PAYEE = Pattern.compile(
        "(?i)\\b(?:at|to|towards)\\s+([A-Za-z0-9&.'\\- ]{2,32}?)(?=\\s+(?:on|ref|upi|avl|avail|bal|via|dated|using|from|with|is|was|has|for)\\b|[.,;(!]|$)");
    private static final Pattern FROM = Pattern.compile(
        "(?i)\\bfrom\\s+([A-Za-z0-9&.'\\- ]{2,32}?)(?=\\s+(?:on|ref|upi|avl|bal|via|to|in|is|was)\\b|[.,;(!]|$)");
    private static final Pattern L4 = Pattern.compile(
        "(?i)(?:a/c|acct|account|card|ending|\\u2022+|\\*{2,}|x{2,})\\s*(?:no\\.?|number|ending|with)?\\s*[:\\-]?\\s*[x*\\u2022.]*\\s*([0-9]{4})\\b");

    static boolean on(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("on", false);
    }

    /** Amount, currency, money in or out, payee and card ending, as well as a short read can tell. */
    static JSONObject parse(String text, String pkg, String title) {
        try {
            String s = text.replaceAll("([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*(?:\\u0631\\.?\\s?\\u0642\\.?|\\u0631\\u064A\\u0627\\u0644)", "QAR $1")
                .replaceAll("(?:\\u0631\\.?\\s?\\u0642\\.?|\\u0631\\u064A\\u0627\\u0644)\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)", "QAR $1");
            Matcher m = AMT.matcher(s);
            String num = null, cw = "";
            while (m.find()) {
                if (BALW.matcher(s.substring(Math.max(0, m.start() - 30), m.start())).find()) continue;
                num = m.group(2) != null ? m.group(2) : m.group(3);
                cw = m.group(1) != null ? m.group(1) : (m.group(4) != null ? m.group(4) : "");
                break;
            }
            if (num == null) return null;
            double amt = Double.parseDouble(num.replace(",", ""));
            if (amt <= 0) return null;
            String c = cw.toUpperCase(Locale.US), cur = c.startsWith("Q") ? "QAR" : (c.startsWith("RS") || c.equals("INR") || c.equals("₹")) ? "INR" : c.equals("$") ? "USD" : c;
            String low = s.toLowerCase(Locale.US);
            Matcher cm = CRED.matcher(low), dm = DEB.matcher(low);
            int ic = cm.find() ? cm.start() : -1, id = dm.find() ? dm.start() : -1;
            String kind = ic >= 0 && (id < 0 || ic < id) ? "in" : "out";
            Matcher si = IN_SURE.matcher(low), so = OUT_SURE.matcher(low);
            int ii = si.find() ? si.start() : -1, io = so.find() ? so.start() : -1;
            if (ii >= 0 || io >= 0) kind = ii >= 0 && (io < 0 || ii <= io) ? "in" : "out";
            String payee = "";
            if (pkg != null && WALLETS.contains(pkg) && title != null && title.length() > 1 && title.length() <= 40 && !title.matches(".*[0-9].*")) payee = title.trim().replaceAll("(?i)^(refund(ed)?|returned|reversed)\\s*(from|by|of)?\\s*", "");
            if (payee.isEmpty()) {
                Matcher p = ("in".equals(kind) ? FROM : PAYEE).matcher(s);
                if (p.find()) payee = p.group(1).trim();
            }
            if (payee.matches("(?i)^(a/c|ac|acct|account|your|card|bank|you|the|this|customer)\\b.*")) payee = "";
            Matcher l = L4.matcher(s);
            JSONObject o = new JSONObject();
            o.put("amt", amt);
            o.put("cur", cur);
            o.put("l4", l.find() ? l.group(1) : "");
            if (cardBill(s)) {
                kind = "tr";
                Matcher cd = CC_CARD.matcher(s);
                o.put("card", cd.find() ? cd.group(5) : "");
                payee = "";
            }
            o.put("kind", kind);
            o.put("payee", payee);
            return o;
        } catch (Exception e) {
            return null;
        }
    }

    static String money(String cur, double a) {
        String n = (a == Math.rint(a)) ? String.format(Locale.US, "%,.0f", a) : String.format(Locale.US, "%,.2f", a);
        if ("INR".equals(cur)) return "₹" + n;
        return (cur == null || cur.isEmpty() ? "" : cur + " ") + n;
    }

    private static String key(String s) {
        String k = s == null ? "" : s.replaceAll("(?i)^(Email|Gmail|Outlook|SMS)\\s*·\\s*", "").replaceAll("<.*>", "").trim().toLowerCase(Locale.US);
        return k.length() > 40 ? k.substring(0, 40) : k;
    }

    /** Takes back the questions for payments from apps that are no longer read. */
    static synchronized void drop(Context c) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONObject nids = new JSONObject(p.getString("nids", "{}")), info = new JSONObject(p.getString("info", "{}")), done = new JSONObject(p.getString("done", "{}"));
            java.util.List<String> gone = new java.util.ArrayList<>();
            java.util.Iterator<String> it = nids.keys();
            while (it.hasNext()) {
                String id = it.next();
                int cut = id.indexOf(':');
                String pk = cut > 0 ? id.substring(0, cut) : "";
                if (pk.isEmpty() || "m".equals(pk) || "test".equals(pk) || DueNotifListener.readApp(c, pk)) continue;
                gone.add(id);
            }
            if (gone.isEmpty()) return;
            androidx.core.app.NotificationManagerCompat nm = androidx.core.app.NotificationManagerCompat.from(c);
            JSONArray rec = new JSONArray(p.getString("rec", "[]")), keep = new JSONArray();
            for (String id : gone) {
                nm.cancel(nids.optInt(id, 0));
                nids.remove(id);
                info.remove(id);
                done.put(id, "skip");
            }
            for (int i = 0; i < rec.length(); i++) if (!gone.contains(rec.getJSONObject(i).optString("id"))) keep.put(rec.getJSONObject(i));
            p.edit().putString("nids", nids.toString()).putString("info", info.toString()).putString("done", trim(done, 800)).putString("rec", keep.toString()).apply();
        } catch (Exception e) {}
    }

    /** A payment was found: ask once, even when the same payment comes by SMS, bank app, wallet and email. */
    static synchronized void pop(Context c, String id, String from, String text, String pkg, String title) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            if (!p.getBoolean("on", false) || id == null) return;
            if (!"mail".equals(pkg) && !p.getBoolean("apps", true)) return;
            JSONObject done = new JSONObject(p.getString("done", "{}"));
            if (done.has(id)) return;
            /* the same alert shown again (the app updates or re-posts it): it was asked about already */
            if (new JSONObject(p.getString("nids", "{}")).has(id) || new JSONObject(p.getString("dup", "{}")).has(id)) return;
            if (oldMsg(text)) return;
            JSONObject o = parse(text, pkg, title);
            if (o == null) return;
            double amt = o.getDouble("amt");
            String cur = o.optString("cur", ""), kind = o.optString("kind", "out"), l4 = o.optString("l4", "");
            long now = System.currentTimeMillis();
            JSONArray rec = new JSONArray(p.getString("rec", "[]")), keep = new JSONArray();
            String dupOf = null;
            String py = o.optString("payee", "");
            for (int i = 0; i < rec.length(); i++) {
                JSONObject r = rec.getJSONObject(i);
                if (now - r.optLong("t") > 36 * 3600000L) continue;
                if (id.equals(r.optString("id"))) return;
                keep.put(r);
                String rl4 = r.optString("l4", ""), rpy = r.optString("py", "");
                /* the same app telling the same payment twice within a few minutes (a wallet that updates its alert)
                   is one payment; two real buys at one shop are minutes apart and still asked */
                boolean samePkg = r.optString("pkg").equals(pkg == null ? "" : pkg), fresh = now - r.optLong("t") < 10 * 60000L;
                boolean shop = samePkg ? fresh && !py.isEmpty() && !rpy.isEmpty() && sameShop(py, rpy) : sameShop(py, rpy);
                if (dupOf == null && Math.abs(r.optDouble("a") - amt) < 0.005 && r.optString("k").equals(kind)
                    && (cur.isEmpty() || r.optString("c").isEmpty() || r.optString("c").equals(cur))
                    && ("tr".equals(kind) ? (!samePkg || fresh) : ((l4.isEmpty() || rl4.isEmpty() || rl4.equals(l4)) && shop))) dupOf = r.optString("id");
            }
            if (dupOf != null) {
                JSONObject links = new JSONObject(p.getString("dup", "{}"));
                links.put(id, dupOf);
                p.edit().putString("dup", trim(links, 60)).putString("rec", keep.toString()).apply();
                if (done.has(dupOf)) decide(c, id, done.getString(dupOf), o, false);
                return;
            }
            JSONObject r = new JSONObject();
            r.put("id", id); r.put("a", amt); r.put("c", cur); r.put("k", kind); r.put("t", now); r.put("l4", l4); r.put("pkg", pkg == null ? "" : pkg); r.put("py", py);
            keep.put(r);
            while (keep.length() > 80) keep.remove(0);
            int nid = 41000 + (p.getInt("n", 0) % 800);
            JSONObject nids = new JSONObject(p.getString("nids", "{}"));
            nids.put(id, nid);
            JSONObject info = new JSONObject(p.getString("info", "{}"));
            info.put(id, o);
            p.edit().putInt("n", p.getInt("n", 0) + 1).putString("rec", keep.toString()).putString("nids", trim(nids, 60)).putString("info", trim(info, 60)).apply();
            JSONArray auto = new JSONArray(p.getString("auto", "[]"));
            boolean trusted = false;
            String k = key(from);
            for (int i = 0; i < auto.length(); i++) if (!k.isEmpty() && k.equals(auto.optString(i))) trusted = true;
            /* banks and cards the app learned from your choices are saved without asking too */
            if (!trusted) {
                String lk = (DueNotifListener.SMSAPP.contains(pkg) ? key(title) : k).replaceAll("^[a-z]{2}-(?=[a-z0-9]{3,})", "").replaceAll("-[a-z]$", "");
                String learn = "," + p.getString("learn", "") + ",";
                if (!lk.isEmpty() && learn.contains("," + lk + "|" + o.optString("l4", "") + ",")) trusted = true;
            }
            if (trusted) decide(c, id, "add", o, false);
            post(c, id, nid, o, from, trusted);
        } catch (Exception ignored) {}
    }

    /** Two names for the same shop share a word ("CITY GRILL DOH" and "City Grill"); an empty name could be anything. */
    static boolean sameShop(String a, String b) {
        Set<String> A = words(a), B = words(b);
        if (A.isEmpty() || B.isEmpty()) return true;
        for (String w : A) if (B.contains(w)) return true;
        return false;
    }

    private static Set<String> words(String s) {
        Set<String> out = new HashSet<>();
        if (s == null) return out;
        for (String w : s.toLowerCase(Locale.US).split("[^a-z]+"))
            if (w.length() >= 3 && !w.matches("the|and|doh|doha|qatar|llc|wll|ltd|pvt|card|bank|payment|purchase|from|with|your")) out.add(w);
        return out;
    }

    /** Opens Payment review at this payment. */
    static PendingIntent openPi(Context c, String id, int nid) {
        Intent open = new Intent(c, MainActivity.class);
        open.setAction("com.personaldiary.app.PAY_OPEN");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("add", "review");
        open.putExtra("payid", id);
        return PendingIntent.getActivity(c, nid * 4 + 3, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean answered(Context c, String id) {
        try { return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("done", "{}")).has(id); } catch (Exception e) { return false; }
    }

    /** The category picked on the pop-up goes with the answer to the app. */
    static synchronized void setCat(Context c, String id, String cat) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            p.edit().putString("pcat", trim(new JSONObject(p.getString("pcat", "{}")).put(id, cat), 100)).apply();
        } catch (Exception ignored) {}
    }

    static PendingIntent act(Context c, String id, int nid, String what) {
        Intent i = new Intent(c, DuePayAction.class);
        i.setAction("com.personaldiary.app.PAY_" + what.toUpperCase(Locale.US));
        i.putExtra("id", id);
        i.putExtra("nid", nid);
        i.putExtra("what", what);
        return PendingIntent.getBroadcast(c, nid * 4 + ("add".equals(what) ? 1 : 2), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void post(Context c, String id, int nid, JSONObject o, String from, boolean added) throws Exception {
        channels(c);
        boolean in = "in".equals(o.optString("kind")), tr = "tr".equals(o.optString("kind"));
        boolean hide = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("hide", false);
        String m = hide ? "" : money(o.optString("cur"), o.optDouble("amt")), payee = o.optString("payee", ""), l4 = o.optString("l4", ""), card = o.optString("card", "");
        String title = (added ? "Added: " : "") + (tr ? "Card bill paid" + (hide ? "" : " " + m) + (card.isEmpty() ? "" : " · card ending " + card)
            : (hide ? (in ? "Money received" : "Payment") : (in ? "Received " : "Paid ") + m) + (payee.isEmpty() ? "" : (in ? " from " : " at ") + payee));
        String src = (from == null ? "" : from) + (l4.isEmpty() || tr ? "" : " · ending " + l4);
        String text = src + (tr ? (added ? ". Saved as a transfer to the card the next time Personal Diary opens." : ". Save it as a transfer from your bank account to the card, not as spending?")
            : added ? ". Saved in your " + (in ? "income" : "expenses") + " the next time Personal Diary opens." : ". Add it to your " + (in ? "income?" : "expenses?"));
        Intent open = new Intent(c, MainActivity.class);
        open.setAction("com.personaldiary.app.PAY_OPEN");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("add", "review");
        open.putExtra("payid", id);
        PendingIntent po = PendingIntent.getActivity(c, nid * 4 + 3, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification pub = new NotificationCompat.Builder(c, CH)
            .setSmallIcon(c.getApplicationInfo().icon)
            .setContentTitle(added ? "Payment added" : "Payment found")
            .setContentText("Unlock to see it in Personal Diary")
            .build();
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH)
            .setSmallIcon(c.getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setPriority(added ? NotificationCompat.PRIORITY_DEFAULT : NotificationCompat.PRIORITY_HIGH)
            .setDefaults(added || (DuePopup.on(c) && DuePopup.kindOn(c, "pay")) ? 0 : NotificationCompat.DEFAULT_ALL)
            .setSilent(!added && DuePopup.on(c) && DuePopup.kindOn(c, "pay"))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(pub)
            .setOnlyAlertOnce(true)
            .setContentIntent(po)
            .setAutoCancel(true)
            .setTimeoutAfter(added ? 6L * 3600000L : 48L * 3600000L);
        if (added) {
            b.setSilent(true);
            b.addAction(0, "Undo", act(c, id, nid, "skip"));
        } else {
            b.addAction(0, tr ? "Add transfer" : in ? "Add income" : "Add expense", act(c, id, nid, "add"));
            b.addAction(0, "Skip", act(c, id, nid, "skip"));
        }
        NotificationManagerCompat.from(c).notify(nid, b.build());
        if (!added) DuePopup.pay(c, id, nid, o.optString("kind"), title, text, tr ? "Add transfer" : in ? "Add income" : "Add expense", act(c, id, nid, "add"), act(c, id, nid, "skip"), po);
    }

    /** The answer for a payment (and for the same payment from other alerts). */
    static synchronized void decide(Context c, String id, String what, JSONObject o, boolean fromUser) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            if (o == null) o = new JSONObject(p.getString("info", "{}")).optJSONObject(id);
            JSONArray a = new JSONArray(p.getString("acts", "[]"));
            JSONObject done = new JSONObject(p.getString("done", "{}"));
            JSONObject links = new JSONObject(p.getString("dup", "{}"));
            Set<String> ids = new HashSet<>();
            ids.add(id);
            Iterator<String> it = links.keys();
            while (it.hasNext()) { String d = it.next(); if (id.equals(links.optString(d)) || d.equals(id)) { ids.add(d); ids.add(links.optString(d)); } }
            long now = System.currentTimeMillis();
            for (String x : ids) {
                if (x == null || x.isEmpty()) continue;
                JSONObject r = new JSONObject();
                r.put("id", x);
                r.put("act", what);
                r.put("t", now);
                if (o != null) { r.put("amt", o.optDouble("amt")); r.put("cur", o.optString("cur")); r.put("kind", o.optString("kind")); }
                String pc = new JSONObject(p.getString("pcat", "{}")).optString(id, "");
                if (!pc.isEmpty() && "add".equals(what)) r.put("cat", pc);
                a.put(r);
                done.put(x, what);
            }
            JSONArray out = new JSONArray();
            for (int i = Math.max(0, a.length() - 100); i < a.length(); i++) out.put(a.get(i));
            p.edit().putString("acts", out.toString()).putString("done", trim(done, 800)).apply();
            if (fromUser) DueNativePlugin.payEvent(id, what);
            java.util.ArrayList<String> gone = new java.util.ArrayList<>();
            for (String x : ids) gone.add("pay:" + x);
            DuePopup.drop(c, gone);
        } catch (Exception ignored) {}
    }

    static synchronized String takeActs(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String s = p.getString("acts", "[]");
        p.edit().putString("acts", "[]").apply();
        return s;
    }

    /** Marks payments as answered in the app (and the same payment from other alerts), and takes their questions away. */
    static synchronized void handled(Context c, java.util.List<String> ids) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONObject done = new JSONObject(p.getString("done", "{}")), nids = new JSONObject(p.getString("nids", "{}")), info = new JSONObject(p.getString("info", "{}")), links = new JSONObject(p.getString("dup", "{}"));
            NotificationManagerCompat nm = NotificationManagerCompat.from(c);
            Set<String> all = new HashSet<>(ids);
            Iterator<String> it = links.keys();
            while (it.hasNext()) { String d = it.next(), to = links.optString(d); if (all.contains(d) || all.contains(to)) { all.add(d); all.add(to); } }
            boolean changed = false;
            java.util.ArrayList<String> gone = new java.util.ArrayList<>();
            for (String id : all) if (id != null && !id.isEmpty() && !"app".equals(done.optString(id))) gone.add("pay:" + id);
            if (!gone.isEmpty()) DuePopup.drop(c, gone);
            for (String id : all) {
                if (id == null || id.isEmpty()) continue;
                int n = nids.optInt(id, 0);
                if (n != 0) { nm.cancel(n); nids.remove(id); info.remove(id); changed = true; }
                if (!done.has(id)) { done.put(id, "app"); changed = true; }
            }
            if (changed) p.edit().putString("done", trim(done, 800)).putString("nids", nids.toString()).putString("info", info.toString()).apply();
        } catch (Exception ignored) {}
    }

    /* the date a message gives for the payment, if it says one (11/10/2026, 2026-10-11, 11-Oct-26, 11Oct26, Oct 11, 2026) */
    private static final Pattern DMY = Pattern.compile("(?<![0-9])([0-3]?[0-9])[-/.]([01]?[0-9])[-/.]((?:19|20)?[0-9]{2})(?![0-9])");
    private static final Pattern YMD = Pattern.compile("(?<![0-9])(20[0-9]{2})[-/]([01]?[0-9])[-/]([0-3]?[0-9])(?![0-9])");
    private static final Pattern DMON = Pattern.compile("(?i)(?<![0-9])([0-3]?[0-9])[- ]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-, ]*((?:19|20)?[0-9]{2})(?![0-9])");
    private static final Pattern MOND = Pattern.compile("(?i)\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.? ([0-3]?[0-9]),? ((?:19|20)[0-9]{2})(?![0-9])");
    private static final String MONS = "janfebmaraprmayjunjulaugsepoctnovdec";

    static long textDate(String s) {
        if (s == null) return -1;
        try {
            int y = -1, m = -1, d = -1, at = Integer.MAX_VALUE;
            Matcher a = YMD.matcher(s);
            if (a.find() && a.start() < at) { at = a.start(); y = Integer.parseInt(a.group(1)); m = Integer.parseInt(a.group(2)); d = Integer.parseInt(a.group(3)); }
            Matcher b = DMY.matcher(s);
            if (b.find() && b.start() < at) { at = b.start(); d = Integer.parseInt(b.group(1)); m = Integer.parseInt(b.group(2)); y = Integer.parseInt(b.group(3)); }
            Matcher e = DMON.matcher(s);
            if (e.find() && e.start() < at) { at = e.start(); d = Integer.parseInt(e.group(1)); m = MONS.indexOf(e.group(2).toLowerCase(Locale.US)) / 3 + 1; y = Integer.parseInt(e.group(3)); }
            Matcher f = MOND.matcher(s);
            if (f.find() && f.start() < at) { at = f.start(); m = MONS.indexOf(f.group(1).toLowerCase(Locale.US)) / 3 + 1; d = Integer.parseInt(f.group(2)); y = Integer.parseInt(f.group(3)); }
            if (y < 0) return -1;
            if (y < 100) y += 2000;
            if (m < 1 || m > 12 || d < 1 || d > 31) return -1;
            java.util.Calendar k = java.util.Calendar.getInstance();
            k.clear();
            k.set(y, m - 1, d);
            return k.getTimeInMillis();
        } catch (Exception x) { return -1; }
    }

    /** A message about a payment more than two days old (a bank app showing it again, or a late email) doesn't pop up. */
    static boolean oldMsg(String s) {
        long d = textDate(s), now = System.currentTimeMillis();
        return d > 0 && d < now - 60L * 3600000L && d > now - 400L * 86400000L;
    }

    static int nid(Context c, String id) {
        try { return new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("nids", "{}")).optInt(id, 0); } catch (Exception e) { return 0; }
    }

    /** A sample, so the person can see how it looks. */
    static void test(Context c) {
        try {
            JSONObject o = new JSONObject();
            o.put("amt", 12.5); o.put("cur", "QAR"); o.put("kind", "out"); o.put("payee", "Test cafe"); o.put("l4", "");
            post(c, "test:" + System.currentTimeMillis(), 40999, o, "Personal Diary test", false);
        } catch (Exception ignored) {}
    }

    private static String trim(JSONObject o, int max) {
        try {
            JSONArray names = o.names();
            if (names == null || names.length() <= max) return o.toString();
            JSONObject out = new JSONObject();
            for (int i = names.length() - max; i < names.length(); i++) out.put(names.getString(i), o.get(names.getString(i)));
            return out.toString();
        } catch (Exception e) { return o.toString(); }
    }
}
''')

write(os.path.join(JAVA, "DuePopup.java"), r'''
package com.personaldiary.app;

import android.app.ActivityOptions;
import android.app.Notification;
import android.app.PendingIntent;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.NotificationManagerCompat;
import java.util.ArrayList;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** The pop-up over other apps for payments and the app's own reminders. It stays on the screen until it is answered:
    Add (with a category), Skip, a reminder's own buttons, or Later, which brings it back in 15 minutes. Several wait in
    a queue, one at a time. A special tone plays when one appears and again every minute, up to 5 times, until it is
    answered. Payments still waiting come back after the phone or the app restarts. */
public class DuePopup {
    static final String PREFS = "due_popup";
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final ArrayList<Item> Q = new ArrayList<>();
    private static final ArrayList<Item> LATER = new ArrayList<>();
    private static View cur;
    private static Item shown;
    private static MediaPlayer mp;
    private static Context app;
    private static final Runnable AGAIN = () -> { if (shown != null && app != null) ring(app, shown); };

    static class Item {
        String key, group, icon, title, text, payId, kind = "", guess = "", tag;
        String[] labels;
        PendingIntent[] acts;
        int nid, payNid, rings;
        boolean pay, alarm, rung;
        String pick = "";
    }

    static SharedPreferences sp(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    static boolean wanted(Context c) { return sp(c).getBoolean("on", true); }

    static boolean on(Context c) { return allowed(c) && wanted(c); }

    static void set(Context ctx, boolean on) {
        final Context c = ctx.getApplicationContext();
        sp(c).edit().putBoolean("on", on).apply();
        H.post(() -> draw(c));
    }

    /** Which kinds pop up: pay, due, rem, doc, bd, fest, budget. */
    static boolean kindOn(Context c, String g) { return sp(c).getBoolean("k_" + g, !"budget".equals(g)); }

    /** A payment found: Add with a category, Skip, Open. */
    static void pay(Context c, String id, int payNid, String kind, String title, String text, String addLabel, PendingIntent add, PendingIntent skip, PendingIntent open) {
        if (!on(c) || !kindOn(c, "pay")) return;
        Item it = new Item();
        it.key = "pay:" + id;
        it.group = "pay";
        it.pay = true;
        it.payId = id;
        it.payNid = payNid;
        it.kind = kind == null ? "" : kind;
        it.icon = "💳";
        it.title = title;
        it.text = text;
        it.labels = new String[]{addLabel, "Skip", "Open"};
        it.acts = new PendingIntent[]{add, skip, open};
        it.guess = "tr".equals(it.kind) ? "" : guess(c, title + " " + text, it.kind);
        it.pick = it.guess;
        enqueue(c, it);
    }

    /** One of the app's own alerts (a due bill, a subscription, a reminder, an appointment, a document). */
    static void own(Context c, StatusBarNotification sbn) {
        try {
            if (sbn == null || !on(c) || Build.VERSION.SDK_INT < 26) return;
            Notification n = sbn.getNotification();
            if (n == null || n.extras == null || !"pd_alerts".equals(n.getChannelId())) return;
            String t = str(n.extras.getCharSequence(Notification.EXTRA_TITLE)), b = str(n.extras.getCharSequence(Notification.EXTRA_TEXT));
            if (t.isEmpty() && b.isEmpty()) return;
            int id = sbn.getId();
            String g = id >= 23000 && id < 24000 ? "nudge" : id >= 20000 && id < 21000 ? "rem" : id >= 21000 && id < 22000 ? "fest" : id >= 22000 && id < 23000 ? "bd"
                : id >= 6500 && id < 7000 ? "bd" : id >= 7000 && id < 8000 ? "doc" : id >= 8000 && id < 9000 ? "budget" : "due";
            if (!kindOn(c, g)) return;
            ArrayList<String> L = new ArrayList<>();
            ArrayList<PendingIntent> I = new ArrayList<>();
            if (n.actions != null) for (Notification.Action a : n.actions) {
                if (a == null || a.actionIntent == null || a.title == null || L.size() >= 2) continue;
                L.add(a.title.toString());
                I.add(a.actionIntent);
            }
            L.add("Open");
            I.add(n.contentIntent);
            Item it = new Item();
            it.key = "own:" + sbn.getTag() + ":" + id;
            it.group = g;
            it.icon = "rem".equals(g) ? "⏰" : "doc".equals(g) ? "🪪" : "bd".equals(g) ? "🎂" : "fest".equals(g) ? "🪔" : "🔔";
            it.title = t;
            it.text = b;
            it.labels = L.toArray(new String[0]);
            it.acts = I.toArray(new PendingIntent[0]);
            it.tag = sbn.getTag();
            it.nid = id;
            it.alarm = sp(c).getBoolean("alarm", false) && !"fest".equals(g) && !"budget".equals(g);
            enqueue(c, it);
        } catch (Exception ignored) {}
    }

    /** The category the app would pick, from the words and shops it learned (sent by the app). */
    static String guess(Context c, String text, String kind) {
        try {
            JSONObject j = new JSONObject(sp(c).getString("cats", "{}"));
            String t = text == null ? "" : text.toLowerCase();
            JSONObject pay = j.optJSONObject("payees");
            if (pay != null) {
                java.util.Iterator<String> it = pay.keys();
                String best = "";
                int len = 0;
                while (it.hasNext()) {
                    String k = it.next();
                    if (k.length() >= 3 && k.length() > len && t.contains(k)) { best = pay.optString(k); len = k.length(); }
                }
                if (!best.isEmpty()) return best;
            }
            JSONArray rules = j.optJSONArray("rules");
            for (int i = 0; rules != null && i < rules.length(); i++) {
                JSONArray r = rules.optJSONArray(i);
                if (r == null || r.length() < 2) continue;
                String k = r.optString(2, "");
                if (!k.isEmpty() && !k.equals(kind)) continue;
                try { if (Pattern.compile(r.optString(0), Pattern.CASE_INSENSITIVE).matcher(t).find()) return r.optString(1); } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return "";
    }

    static void enqueue(Context ctx, Item it) {
        final Context c = ctx.getApplicationContext();
        app = c;
        H.post(() -> {
            for (Item l : LATER) if (l.key.equals(it.key)) return;
            for (int i = 0; i < Q.size(); i++) if (Q.get(i).key.equals(it.key)) { it.rung = Q.get(i).rung; Q.set(i, it); if (shown != null && shown.key.equals(it.key)) shown = it; draw(c); save(c); return; }
            Q.add(it);
            save(c);
            draw(c);
        });
    }

    /** The payments still waiting, kept so they come back after a restart. */
    static void save(Context c) {
        try {
            JSONArray a = new JSONArray();
            ArrayList<Item> all = new ArrayList<>(Q);
            all.addAll(LATER);
            for (Item it : all) if (it.pay) a.put(new JSONObject().put("id", it.payId).put("nid", it.payNid).put("kind", it.kind).put("title", it.title).put("text", it.text).put("label", it.labels[0]));
            sp(c).edit().putString("q", a.toString()).apply();
        } catch (Exception ignored) {}
    }

    /** After the listener connects or the app opens: bring back payments still not answered. */
    static void resume(Context c) {
        try {
            if (!on(c)) return;
            JSONArray a = new JSONArray(sp(c).getString("q", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.optJSONObject(i);
                if (o == null) continue;
                String id = o.optString("id");
                if (id.isEmpty() || DuePay.answered(c, id)) continue;
                int nid = o.optInt("nid");
                pay(c, id, nid, o.optString("kind"), o.optString("title"), o.optString("text"), o.optString("label", "Add"),
                    DuePay.act(c, id, nid, "add"), DuePay.act(c, id, nid, "skip"), DuePay.openPi(c, id, nid));
            }
        } catch (Exception ignored) {}
    }

    /** Answered (or Later): it leaves, and the next one shows. */
    static void done(Context c, Item it, boolean later) {
        Q.remove(it);
        if (shown == it) shown = null;
        stopRing();
        if (later) LATER.add(it);
        save(c);
        if (later) H.postDelayed(() -> {
            if (!LATER.remove(it)) return;
            if (it.pay && DuePay.answered(c, it.payId)) { save(c); return; }
            it.rung = false;
            it.rings = 0;
            enqueue(c, it);
        }, 15 * 60000L);
        draw(c);
    }

    private static int dp(Context c, float v) { return (int) (v * c.getResources().getDisplayMetrics().density); }

    private static TextView chip(Context c, String label, boolean on) {
        TextView b = new TextView(c);
        b.setText(label);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        b.setTypeface(on ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        b.setTextColor(on ? Color.parseColor("#06231C") : Color.WHITE);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(c, 14));
        g.setColor(on ? Color.parseColor("#FFD166") : Color.parseColor("#22FFFFFF"));
        b.setBackground(g);
        b.setPadding(dp(c, 12), dp(c, 7), dp(c, 12), dp(c, 7));
        return b;
    }

    /** Draws the first in the queue, or takes the pop-up away when none is left. */
    static void draw(Context c) {
        try {
            WindowManager wm = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
            if (Q.isEmpty() || !on(c)) { remove(c); shown = null; stopRing(); return; }
            Item it = Q.get(0);
            boolean fresh = shown != it;
            shown = it;
            LinearLayout card = new LinearLayout(c);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setPadding(dp(c, 16), dp(c, 14), dp(c, 14), dp(c, 12));
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#F5182824"));
            bg.setCornerRadius(dp(c, 22));
            bg.setStroke(Math.max(1, dp(c, 1.5f)), Color.parseColor(it.pay ? "#AA46C9AB" : "#AAFFD166"));
            card.setBackground(bg);
            card.setElevation(dp(c, 12));
            LinearLayout head = new LinearLayout(c);
            head.setOrientation(LinearLayout.HORIZONTAL);
            head.setGravity(Gravity.CENTER_VERTICAL);
            TextView ic = new TextView(c);
            ic.setText(it.icon);
            ic.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
            ic.setPadding(0, 0, dp(c, 10), 0);
            TextView tt = new TextView(c);
            tt.setText(it.title);
            tt.setTextColor(Color.WHITE);
            tt.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
            tt.setTypeface(Typeface.DEFAULT_BOLD);
            tt.setMaxLines(2);
            tt.setEllipsize(TextUtils.TruncateAt.END);
            head.addView(ic);
            head.addView(tt, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            if (Q.size() > 1) {
                TextView n = chip(c, "1 of " + Q.size(), false);
                n.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
                head.addView(n);
            }
            card.addView(head);
            if (it.text != null && !it.text.isEmpty()) {
                TextView bt = new TextView(c);
                bt.setText(it.text);
                bt.setTextColor(Color.parseColor("#E6FFFFFF"));
                bt.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
                bt.setMaxLines(4);
                bt.setEllipsize(TextUtils.TruncateAt.END);
                bt.setPadding(dp(c, 32), dp(c, 4), 0, dp(c, 8));
                card.addView(bt);
            }
            if (it.pay && !"tr".equals(it.kind)) {
                TextView cl = new TextView(c);
                cl.setText("Category");
                cl.setTextColor(Color.parseColor("#B3FFFFFF"));
                cl.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
                cl.setPadding(0, dp(c, 2), 0, dp(c, 4));
                card.addView(cl);
                HorizontalScrollView hs = new HorizontalScrollView(c);
                hs.setHorizontalScrollBarEnabled(false);
                LinearLayout chips = new LinearLayout(c);
                chips.setOrientation(LinearLayout.HORIZONTAL);
                ArrayList<String> cats = new ArrayList<>();
                if (!it.guess.isEmpty()) cats.add(it.guess);
                try {
                    JSONArray a = new JSONObject(sp(c).getString("cats", "{}")).optJSONArray("in".equals(it.kind) ? "in" : "out");
                    for (int i = 0; a != null && i < a.length() && cats.size() < 9; i++) { String s = a.optString(i); if (!s.isEmpty() && !cats.contains(s)) cats.add(s); }
                } catch (Exception ignored) {}
                for (String s : cats) {
                    TextView b = chip(c, s, s.equals(it.pick));
                    b.setOnClickListener(v -> { it.pick = s.equals(it.pick) ? "" : s; draw(c); });
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                    lp.setMargins(0, 0, dp(c, 6), 0);
                    chips.addView(b, lp);
                }
                hs.addView(chips);
                if (!cats.isEmpty()) card.addView(hs);
            }
            LinearLayout row = new LinearLayout(c);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
            row.setPadding(0, dp(c, 10), 0, 0);
            TextView later = new TextView(c);
            later.setText("Later");
            later.setTextColor(Color.parseColor("#B3FFFFFF"));
            later.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
            later.setPadding(dp(c, 6), dp(c, 9), dp(c, 10), dp(c, 9));
            later.setOnClickListener(v -> done(c, it, true));
            row.addView(later, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            for (int i = 0; i < it.labels.length; i++) {
                final PendingIntent pi = it.acts[i];
                if (pi == null && !"OK".equals(it.labels[i])) continue;
                final boolean first = i == 0;
                TextView b = new TextView(c);
                b.setText(first && it.pay && !it.pick.isEmpty() ? it.labels[i] + " · " + it.pick : it.labels[i]);
                b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
                b.setTypeface(Typeface.DEFAULT_BOLD);
                b.setTextColor(first ? Color.parseColor("#06231C") : Color.WHITE);
                GradientDrawable bb = new GradientDrawable();
                bb.setCornerRadius(dp(c, 16));
                bb.setColor(first ? Color.parseColor("#46C9AB") : Color.parseColor("#26FFFFFF"));
                b.setBackground(bb);
                b.setPadding(dp(c, 14), dp(c, 10), dp(c, 14), dp(c, 10));
                b.setMaxLines(1);
                LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                bl.setMargins(dp(c, 6), 0, 0, 0);
                b.setOnClickListener(v -> {
                    if (first && it.pay && !it.pick.isEmpty()) DuePay.setCat(c, it.payId, it.pick);
                    if (pi != null) fire(c, pi);
                    boolean open = "Open".equals(it.labels[it.labels.length - 1]) && pi == it.acts[it.acts.length - 1] && !first;
                    if (it.nid != 0 && !open) try { NotificationManagerCompat.from(c).cancel(it.tag, it.nid); } catch (Exception ignored) {}
                    done(c, it, open);
                });
                row.addView(b, bl);
            }
            card.addView(row);
            /* a tap on the text opens it in the app; there is no swipe away: it waits to be answered */
            int oi = -1;
            for (int i = 0; i < it.labels.length; i++) if ("Open".equals(it.labels[i]) && it.acts[i] != null) oi = i;
            final PendingIntent tapPi = oi >= 0 ? it.acts[oi] : null;
            final float[] at = new float[2];
            card.setOnTouchListener((v, e) -> {
                if (e.getAction() == MotionEvent.ACTION_DOWN) { at[0] = e.getRawX(); at[1] = e.getRawY(); return true; }
                if (e.getAction() == MotionEvent.ACTION_UP && tapPi != null && Math.abs(e.getRawX() - at[0]) < dp(c, 12) && Math.abs(e.getRawY() - at[1]) < dp(c, 12)) {
                    fire(c, tapPi);
                    done(c, it, true);
                }
                return true;
            });
            LinearLayout wrap = new LinearLayout(c);
            int m = dp(c, 10);
            wrap.setPadding(m, m, m, m);
            wrap.addView(card, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP;
            int sbId = c.getResources().getIdentifier("status_bar_height", "dimen", "android");
            lp.y = sbId > 0 ? c.getResources().getDimensionPixelSize(sbId) : dp(c, 28);
            remove(c);
            wm.addView(wrap, lp);
            cur = wrap;
            if (fresh && !it.rung) { it.rung = true; ring(c, it); }
        } catch (Exception ignored) {}
    }

    /** The special tone (or the one picked in the app), then again every minute up to 5 times while unanswered. */
    static void ring(Context c, Item it) {
        H.removeCallbacks(AGAIN);
        SharedPreferences p = sp(c);
        if (p.getBoolean("vib", true)) vibrate(c);
        String tone = p.getString("tone", "chime");
        if (!"off".equals(tone)) try {
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            boolean quiet = am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
            if (!quiet || it.alarm) {
                Uri u = "chime".equals(tone) ? Uri.parse("android.resource://" + c.getPackageName() + "/raw/due_chime")
                    : "system".equals(tone) ? RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION) : Uri.parse(tone);
                stopSound();
                if (!play(c, u, it.alarm) && !"chime".equals(tone)) play(c, Uri.parse("android.resource://" + c.getPackageName() + "/raw/due_chime"), it.alarm);
            }
        } catch (Exception ignored) {}
        if (p.getBoolean("rep", true) && it.rings < 4) { it.rings++; H.postDelayed(AGAIN, 60000); }
    }

    private static boolean play(Context c, Uri u, boolean alarm) {
        MediaPlayer m = new MediaPlayer();
        try {
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(alarm ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION_EVENT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            m.setDataSource(c, u);
            m.setOnCompletionListener(x -> { try { x.release(); } catch (Exception ignored) {} if (mp == x) mp = null; });
            m.prepare();
            m.start();
            mp = m;
            return true;
        } catch (Exception e) {
            try { m.release(); } catch (Exception ignored) {}
            return false;
        }
    }

    static void vibrate(Context c) {
        try {
            Vibrator v = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            long[] w = {0, 260, 160, 260};
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(w, -1));
            else v.vibrate(w, -1);
        } catch (Exception ignored) {}
    }

    static void stopSound() {
        try { if (mp != null) { mp.stop(); mp.release(); } } catch (Exception ignored) {}
        mp = null;
    }

    static void stopRing() {
        H.removeCallbacks(AGAIN);
        stopSound();
    }

    /** Answered somewhere else (in the app or from the notification): take it off the screen. */
    static void drop(Context ctx, String key) {
        java.util.ArrayList<String> one = new java.util.ArrayList<>();
        one.add(key);
        drop(ctx, one);
    }

    static void drop(Context ctx, java.util.List<String> keys) {
        final Context c = ctx.getApplicationContext();
        final java.util.HashSet<String> K = new java.util.HashSet<>(keys);
        H.post(() -> {
            boolean gone = false;
            for (int i = Q.size() - 1; i >= 0; i--) if (K.contains(Q.get(i).key)) { Item it = Q.remove(i); gone = true; if (shown == it) { shown = null; stopRing(); } }
            for (int i = LATER.size() - 1; i >= 0; i--) if (K.contains(LATER.get(i).key)) { LATER.remove(i); gone = true; }
            if (!gone) return;
            save(c);
            draw(c);
        });
    }

    /** A test from the app's settings: shows a sample and plays the tone. */
    static void test(Context c) {
        Item it = new Item();
        it.key = "test:" + System.currentTimeMillis();
        it.group = "rem";
        it.icon = "🔔";
        it.title = "This is how alerts look";
        it.text = "It stays until you answer it, with your tone. Tap OK.";
        it.labels = new String[]{"OK"};
        it.acts = new PendingIntent[]{null};
        enqueue(c, it);
    }

    /** Android 14 and later only let a tap start the app when the sender says so. */
    static void fire(Context c, PendingIntent pi) {
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                ActivityOptions o = ActivityOptions.makeBasic();
                o.setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
                pi.send(c, 0, null, null, null, null, o.toBundle());
            } else pi.send();
        } catch (Exception e) {
            try { pi.send(); } catch (Exception ignored) {}
        }
    }

    static void remove(Context c) {
        try { if (cur != null) ((WindowManager) c.getSystemService(Context.WINDOW_SERVICE)).removeView(cur); } catch (Exception ignored) {}
        cur = null;
    }

    private static String str(CharSequence s) { return s == null ? "" : s.toString(); }
}
''')

write(os.path.join(JAVA, "DuePayAction.java"), r'''
package com.personaldiary.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;
import androidx.core.app.NotificationManagerCompat;

/** Add or Skip pressed on a payment notification. */
public class DuePayAction extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        try {
            String id = i.getStringExtra("id"), what = i.getStringExtra("what");
            int nid = i.getIntExtra("nid", 0);
            if (id == null || what == null) return;
            if (nid != 0) NotificationManagerCompat.from(c).cancel(nid);
            if (id.startsWith("test:")) {
                Toast.makeText(c.getApplicationContext(), "add".equals(what) ? "This is how adding works. The test isn't saved." : "Skipped", Toast.LENGTH_SHORT).show();
                return;
            }
            DuePay.decide(c, id, what, null, true);
            Toast.makeText(c.getApplicationContext(), "add".equals(what) ? "Added to Personal Diary" : "Skipped", Toast.LENGTH_SHORT).show();
        } catch (Exception ignored) {}
    }
}
''')

# ---------------------------------------------------------------- resources
write(os.path.join(RES, "layout/due_widget.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:paddingStart="16dp" android:paddingEnd="16dp" android:paddingTop="14dp" android:paddingBottom="14dp"
    android:background="@drawable/due_widget_bg">
    <TextView android:id="@+id/w_l1" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:text="Personal Diary" android:textColor="#FFFFFF" android:textSize="20sp" android:textStyle="bold"
        android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/w_l2" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="2dp" android:text="Safe to spend and today’s plan" android:textColor="#CDEEE4" android:textSize="15sp" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/w_plt" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="10dp" android:text="TODAY’S PLAN" android:textColor="#8FE0C8" android:textSize="12.5sp" android:textStyle="bold"
        android:letterSpacing="0.08" android:maxLines="1" />
    <TextView android:id="@+id/w_l3" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="3dp" android:text="Nothing planned today" android:textColor="#FFFFFF" android:textSize="17sp"
        android:lineSpacingExtra="4dp" android:maxLines="7" android:ellipsize="end" />
    <TextView android:id="@+id/w_upt" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="10dp" android:text="COMING UP" android:textColor="#8FE0C8" android:textSize="12.5sp" android:textStyle="bold"
        android:letterSpacing="0.08" android:maxLines="1" android:visibility="gone" />
    <TextView android:id="@+id/w_next" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="3dp" android:text="" android:textColor="#E8F6F1" android:textSize="15sp"
        android:lineSpacingExtra="3dp" android:maxLines="6" android:ellipsize="end" android:visibility="gone" />
    <TextView android:id="@+id/w_attn" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:layout_marginTop="8dp" android:text="" android:textColor="#FFD98A" android:textSize="14.5sp"
        android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
    <TextView android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:text="" />
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content"
        android:orientation="horizontal" android:layout_marginTop="10dp">
        <TextView android:id="@+id/w_out" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:gravity="center" android:paddingTop="10dp" android:paddingBottom="10dp" android:text="+ Expense" android:textColor="#0F6B5C"
            android:textSize="15sp" android:textStyle="bold" android:maxLines="1" android:background="@drawable/due_widget_btn" />
        <TextView android:id="@+id/w_in" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:layout_marginStart="6dp" android:gravity="center" android:paddingTop="10dp" android:paddingBottom="10dp" android:text="+ Income"
            android:textColor="#0F6B5C" android:textSize="15sp" android:textStyle="bold" android:maxLines="1" android:background="@drawable/due_widget_btn" />
        <TextView android:id="@+id/w_sms" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:layout_marginStart="6dp" android:gravity="center" android:paddingTop="10dp" android:paddingBottom="10dp" android:text="Bank SMS"
            android:textColor="#0F6B5C" android:textSize="15sp" android:textStyle="bold" android:maxLines="1" android:background="@drawable/due_widget_btn" />
        <TextView android:id="@+id/w_mic" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:layout_marginStart="6dp" android:gravity="center" android:paddingTop="10dp" android:paddingBottom="10dp"
            android:paddingStart="14dp" android:paddingEnd="14dp" android:text="&#x1F3A4;" android:textColor="#0F6B5C"
            android:textSize="15sp" android:background="@drawable/due_widget_btn" android:contentDescription="Add by voice" />
    </LinearLayout>
</LinearLayout>
''')

def cal_layout():
    days = [str(i + 1) if i < 30 else "" for i in range(42)]
    heads = "".join('\n        <TextView android:id="@+id/wh%d" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:gravity="center" android:text="%s" android:textColor="#8FE0C8" android:textSize="12.5sp" android:textStyle="bold" />' % (i, "MTWTFSS"[i]) for i in range(7))
    rows = ""
    for r in range(6):
        cells = "".join('\n        <TextView android:id="@+id/wc%d" android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="1" android:layout_margin="1dp" android:gravity="center" android:text="%s" android:textColor="#FFFFFF" android:textSize="16sp" android:lineSpacingMultiplier="0.85" android:includeFontPadding="false" android:maxLines="3" />' % (r * 7 + k, days[r * 7 + k]) for k in range(7))
        rows += '\n    <LinearLayout android:id="@+id/wr%d" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="horizontal">%s\n    </LinearLayout>' % (r, cells)
    return '''<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/wc_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="12dp" android:background="@drawable/due_widget_bg">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical">
        <TextView android:id="@+id/wc_prev" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:paddingStart="10dp" android:paddingEnd="14dp" android:paddingTop="4dp" android:paddingBottom="4dp"
            android:text="&#x2039;" android:textColor="#FFFFFF" android:textSize="26sp" android:textStyle="bold" android:contentDescription="Previous month" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:gravity="center">
            <TextView android:id="@+id/wc_title" android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center"
                android:text="Calendar" android:textColor="#FFFFFF" android:textSize="19sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
            <TextView android:id="@+id/wc_sub" android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center"
                android:text="Tamil dates · holidays · festivals" android:textColor="#CDEEE4" android:textSize="13sp" android:maxLines="1" android:ellipsize="end" />
        </LinearLayout>
        <TextView android:id="@+id/wc_next" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:paddingStart="14dp" android:paddingEnd="10dp" android:paddingTop="4dp" android:paddingBottom="4dp"
            android:text="&#x203A;" android:textColor="#FFFFFF" android:textSize="26sp" android:textStyle="bold" android:contentDescription="Next month" />
    </LinearLayout>
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:layout_marginTop="6dp">''' + heads + '''
    </LinearLayout>''' + rows + '''
    <TextView android:id="@+id/wc_foot" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="6dp"
        android:text="" android:textColor="#FFFFFF" android:textSize="15sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/wc_foot2" android:layout_width="match_parent" android:layout_height="wrap_content"
        android:text="" android:textColor="#CDEEE4" android:textSize="13.5sp" android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
</LinearLayout>
'''
write(os.path.join(RES, "layout/due_cal_widget.xml"), cal_layout())

def notes_layout():
    rows = "".join('''
    <TextView android:id="@+id/wn%d" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="8dp"
        android:paddingStart="12dp" android:paddingEnd="12dp" android:paddingTop="9dp" android:paddingBottom="9dp" android:background="@drawable/due_notes_row"
        android:text="" android:textColor="#3B3415" android:textSize="16sp" android:lineSpacingExtra="2dp" android:maxLines="3" android:ellipsize="end" android:visibility="gone" />''' % i for i in range(6))
    return '''<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/wn_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/due_notes_bg">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical">
        <TextView android:id="@+id/wn_title" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:text="&#x1F4DD; Notes" android:textColor="#5A4A12" android:textSize="19sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
        <TextView android:id="@+id/wn_add" android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:paddingStart="14dp" android:paddingEnd="14dp" android:paddingTop="8dp" android:paddingBottom="8dp" android:background="@drawable/due_notes_btn"
            android:text="+ Note" android:textColor="#FFFFFF" android:textSize="15sp" android:textStyle="bold" />
    </LinearLayout>''' + rows + '''
    <TextView android:id="@+id/wn_empty" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="10dp"
        android:text="Shopping lists, ideas and things to remember. Pin a note to see it here." android:textColor="#6B5A20" android:textSize="15sp" />
    <TextView android:id="@+id/wn_more" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="8dp"
        android:text="" android:textColor="#6B5A20" android:textSize="14sp" android:visibility="gone" />
</LinearLayout>
'''
write(os.path.join(RES, "layout/due_notes_widget.xml"), notes_layout())
write(os.path.join(RES, "layout/due_quick_widget.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/wq_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:gravity="center" android:padding="6dp" android:background="@drawable/due_widget_bg">
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="+" android:textColor="#FFFFFF"
        android:textSize="30sp" android:textStyle="bold" android:includeFontPadding="false" />
    <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="Expense" android:textColor="#CDEEE4"
        android:textSize="12.5sp" android:textStyle="bold" android:maxLines="1" />
</LinearLayout>
''')
write(os.path.join(RES, "layout/due_panch_widget.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/wp_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/due_widget_bg">
    <TextView android:id="@+id/wp_a" android:layout_width="match_parent" android:layout_height="wrap_content" android:text="Panchangam"
        android:textColor="#FFFFFF" android:textSize="19sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/wp_g" android:layout_width="match_parent" android:layout_height="wrap_content" android:text="Tamil date, tithi, star, Rahu kalam"
        android:textColor="#CDEEE4" android:textSize="13.5sp" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/wp_t" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="8dp" android:text=""
        android:textColor="#FFFFFF" android:textSize="15sp" android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
    <TextView android:id="@+id/wp_s" android:layout_width="match_parent" android:layout_height="wrap_content" android:text=""
        android:textColor="#FFFFFF" android:textSize="15sp" android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
    <TextView android:id="@+id/wp_r" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="6dp" android:text=""
        android:textColor="#FFD98A" android:textSize="14.5sp" android:maxLines="1" android:ellipsize="end" android:visibility="gone" />
    <TextView android:id="@+id/wp_y" android:layout_width="match_parent" android:layout_height="wrap_content" android:text=""
        android:textColor="#CDEEE4" android:textSize="13.5sp" android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
    <TextView android:id="@+id/wp_e" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="6dp" android:text=""
        android:textColor="#8FE0C8" android:textSize="14.5sp" android:textStyle="bold" android:maxLines="2" android:ellipsize="end" android:visibility="gone" />
</LinearLayout>
''')
write(os.path.join(RES, "xml/due_quick_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="40dp" android:minHeight="40dp" android:targetCellWidth="1" android:targetCellHeight="1"
    android:initialLayout="@layout/due_quick_widget" android:previewLayout="@layout/due_quick_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_quick" android:widgetCategory="home_screen" />
''')
write(os.path.join(RES, "layout/due_ahead_widget.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/wa_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/due_widget_bg">
    <TextView android:id="@+id/wa_t" android:layout_width="match_parent" android:layout_height="wrap_content" android:text="MONEY AHEAD"
        android:textColor="#CDEEE4" android:textSize="12sp" android:textStyle="bold" android:letterSpacing="0.06" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/wa_v" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text="Open the app once"
        android:textColor="#FFFFFF" android:textSize="24sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
    <TextView android:id="@+id/wa_l" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="2dp" android:text=""
        android:textColor="#CDEEE4" android:textSize="13.5sp" android:maxLines="2" android:ellipsize="end" />
    <TextView android:id="@+id/wa_n" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="8dp" android:text=""
        android:textColor="#FFD98A" android:textSize="14sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" android:visibility="gone" />
</LinearLayout>
''')
write(os.path.join(RES, "xml/due_ahead_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp" android:minHeight="110dp" android:updatePeriodMillis="1800000" android:targetCellWidth="3" android:targetCellHeight="2"
    android:initialLayout="@layout/due_ahead_widget" android:previewLayout="@layout/due_ahead_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_ahead" android:widgetCategory="home_screen" />
''')
write(os.path.join(RES, "xml/due_panch_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp" android:minHeight="110dp" android:updatePeriodMillis="1800000" android:targetCellWidth="3" android:targetCellHeight="2"
    android:initialLayout="@layout/due_panch_widget" android:previewLayout="@layout/due_panch_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_panch" android:widgetCategory="home_screen" />
''')

def due_chime(path):
    """A short three-note chime for the pop-ups (E, G, high C), written as a WAV file."""
    import wave, struct, math
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sr, frames = 22050, bytearray()
    for f, d in [(659.25, 0.15), (783.99, 0.15), (1046.5, 0.55), (0, 0.12), (783.99, 0.12), (1046.5, 0.5)]:
        n = int(sr * d)
        for i in range(n):
            t = i / sr
            env = 0 if f == 0 else math.exp(-4.0 * t / d) * min(1.0, i / (sr * 0.006))
            v = env * (0.62 * math.sin(2 * math.pi * f * t) + 0.22 * math.sin(4 * math.pi * f * t) + 0.08 * math.sin(6 * math.pi * f * t))
            frames += struct.pack("<h", int(max(-1.0, min(1.0, v)) * 24000))
    w = wave.open(path, "wb")
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes(bytes(frames))
    w.close()


due_chime(os.path.join(RES, "raw/due_chime.wav"))
write(os.path.join(RES, "drawable/due_cal_today.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#FFFFFF" /><corners android:radius="12dp" />
</shape>
''')
write(os.path.join(RES, "drawable/due_notes_bg.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#FFF4CC" /><corners android:radius="20dp" />
</shape>
''')
write(os.path.join(RES, "drawable/due_notes_row.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#FFFDF4" /><corners android:radius="12dp" />
</shape>
''')
write(os.path.join(RES, "drawable/due_notes_btn.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#8A6D12" /><corners android:radius="14dp" />
</shape>
''')
write(os.path.join(RES, "drawable/due_widget_bg.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#0F6B5C" /><corners android:radius="20dp" />
</shape>
''')
write(os.path.join(RES, "drawable/due_widget_btn.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#FFFFFF" /><corners android:radius="14dp" />
</shape>
''')
write(os.path.join(RES, "xml/due_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp" android:minHeight="180dp" android:updatePeriodMillis="1800000"
    android:targetCellWidth="4" android:targetCellHeight="3"
    android:initialLayout="@layout/due_widget" android:previewLayout="@layout/due_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_main" android:widgetCategory="home_screen" />
''')
write(os.path.join(RES, "xml/due_cal_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp" android:minHeight="250dp" android:updatePeriodMillis="1800000"
    android:targetCellWidth="4" android:targetCellHeight="4"
    android:initialLayout="@layout/due_cal_widget" android:previewLayout="@layout/due_cal_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_cal" android:widgetCategory="home_screen" />
''')
write(os.path.join(RES, "xml/due_notes_widget_info.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp" android:minHeight="110dp" android:updatePeriodMillis="1800000"
    android:targetCellWidth="3" android:targetCellHeight="2"
    android:initialLayout="@layout/due_notes_widget" android:previewLayout="@layout/due_notes_widget" android:resizeMode="horizontal|vertical"
    android:description="@string/ds_w_notes" android:widgetCategory="home_screen" />
''')
write(os.path.join(RES, "values/due_strings.xml"), '''
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="ds_add_out">Add expense</string>
    <string name="ds_add_in">Add income</string>
    <string name="ds_add_sms">Paste bank SMS</string>
    <string name="ds_w_main">Today’s plan, what’s coming up, safe to spend and quick add</string>
    <string name="ds_w_cal">The month with Tamil dates, holidays, festivals, reminders and birthdays</string>
    <string name="ds_w_notes">Pinned notes and checklists</string>
    <string name="ds_w_quick">One tap to add an expense</string>
    <string name="ds_w_panch">Today’s Tamil date, tithi, star and Rahu kalam</string>
    <string name="ds_w_ahead">Your balance in 60 days, the lowest point and family messages</string>
</resources>
''')


def shortcut(sid, label, add):
    return ('''    <shortcut android:shortcutId="%s" android:enabled="true" android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/%s" android:shortcutLongLabel="@string/%s">
        <intent android:action="android.intent.action.VIEW" android:targetPackage="com.personaldiary.app"
            android:targetClass="com.personaldiary.app.MainActivity">
            <extra android:name="add" android:value="%s" />
        </intent>
    </shortcut>
''' % (sid, label, label, add))


write(os.path.join(RES, "xml/shortcuts.xml"),
      '<?xml version="1.0" encoding="utf-8"?>\n<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">\n'
      + shortcut("add_out", "ds_add_out", "out") + shortcut("add_in", "ds_add_in", "in")
      + shortcut("add_sms", "ds_add_sms", "sms") + "</shortcuts>\n")

# ---------------------------------------------------------------- manifest, gradle, theme
MAN = os.path.join(MAIN, "AndroidManifest.xml")
edit(MAN, '''                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
''', '''                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.SEND" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
                <data android:mimeType="application/json" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="personaldiary" android:host="auth" />
            </intent-filter>
            <meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts" />
''')
edit(MAN, '''        <provider
            android:name="androidx.core.content.FileProvider"''', '''        <meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="ocr" />

        <service android:name=".DueNotifListener" android:label="Personal Diary payment alerts"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE" android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <receiver android:name=".DuePayAction" android:exported="false" />

        <receiver android:name=".DueWidget" android:exported="true" android:label="Personal Diary">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_widget_info" />
        </receiver>

        <receiver android:name=".DueCalWidget" android:exported="true" android:label="Diary calendar">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_cal_widget_info" />
        </receiver>

        <receiver android:name=".DueNotesWidget" android:exported="true" android:label="Diary notes">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_notes_widget_info" />
        </receiver>

        <receiver android:name=".DueQuickWidget" android:exported="true" android:label="Diary quick add">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_quick_widget_info" />
        </receiver>

        <receiver android:name=".DueAheadWidget" android:exported="true" android:label="Money ahead">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_ahead_widget_info" />
        </receiver>

        <receiver android:name=".DuePanchWidget" android:exported="true" android:label="Tamil panchangam">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/due_panch_widget_info" />
        </receiver>

        <provider
            android:name="androidx.core.content.FileProvider"''')
edit(MAN, '''    <uses-permission android:name="android.permission.INTERNET" />''',
     '''    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.READ_SMS" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.READ_CALENDAR" />
    <uses-permission android:name="android.permission.WRITE_CALENDAR" />
    <queries>
        <intent><action android:name="android.speech.action.RECOGNIZE_SPEECH" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
    </queries>''')
edit(os.path.join(A, "app/build.gradle"),
     '''    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"''',
     '''    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
    implementation "androidx.biometric:biometric:1.1.0"
    implementation "com.google.android.gms:play-services-auth:21.2.0"
    implementation "androidx.work:work-runtime:2.9.1"
    implementation "com.google.android.gms:play-services-mlkit-text-recognition:19.0.1"''')
edit(os.path.join(RES, "values/styles.xml"),
     '''        <item name="windowNoTitle">true</item>''',
     '''        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">%s</item>
        <item name="android:navigationBarColor">#FFFFFF</item>''' % GREEN)

# ---------------------------------------------------------------- app icon and opening screen
try:
    from PIL import Image
    src = Image.open(ICON).convert("RGBA")
    green = (15, 107, 92, 255)
    for dens, size in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        d = os.path.join(RES, "mipmap-" + dens)
        os.makedirs(d, exist_ok=True)
        icon = src.resize((size, size), Image.LANCZOS)
        icon.save(os.path.join(d, "ic_launcher.png"))
        icon.save(os.path.join(d, "ic_launcher_round.png"))
        fg = Image.new("RGBA", (size * 9 // 4, size * 9 // 4), (0, 0, 0, 0))
        inner = src.resize((size * 3 // 2, size * 3 // 2), Image.LANCZOS)
        fg.paste(inner, ((fg.width - inner.width) // 2, (fg.height - inner.height) // 2))
        fg.save(os.path.join(d, "ic_launcher_foreground.png"))
    for root, _dirs, files in os.walk(RES):
        for f in files:
            p = os.path.join(root, f)
            if f == "splash.png":
                old = Image.open(p)
                w, h = old.size
                bg = Image.new("RGBA", (w, h), green)
                s = max(48, min(w, h) // 4)
                ic = src.resize((s, s), Image.LANCZOS)
                bg.paste(ic, ((w - s) // 2, (h - s) // 2))
                bg.convert("RGB").save(p)
            if f == "ic_launcher_background.xml" and "values" in root:
                t = open(p, encoding="utf-8").read()
                open(p, "w", encoding="utf-8").write(re.sub(r"#[0-9A-Fa-f]{6,8}", GREEN, t))
    print("native_setup: icons and opening screen done")
except Exception as e:  # the app still builds with the default icon
    print("native_setup: icon step skipped:", e)

print("native_setup: done")
