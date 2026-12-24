package com.tahirenterprises.digitalkhairpur;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);

        Uri callback = intent == null ? null : intent.getData();
        if (callback == null
                || !"pk.digitalkhairpur.app".equals(callback.getScheme())
                || !"login-callback".equals(callback.getHost())
                || bridge == null) {
            return;
        }

        Uri.Builder destination = Uri.parse(bridge.getLocalUrl())
                .buildUpon()
                .clearQuery()
                .fragment("account");

        String code = callback.getQueryParameter("code");
        if (code != null && !code.isEmpty()) {
            destination.appendQueryParameter("code", code);
        } else {
            String error = callback.getQueryParameter("error_description");
            if (error == null || error.isEmpty()) error = callback.getQueryParameter("error");
            if (error == null || error.isEmpty()) error = "Google sign-in could not be completed.";
            destination.appendQueryParameter("auth_error", error);
        }

        String targetUrl = destination.build().toString();
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(targetUrl));
    }
}
