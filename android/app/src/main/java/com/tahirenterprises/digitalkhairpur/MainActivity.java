package com.tahirenterprises.digitalkhairpur;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.CookieManager;
import android.content.Intent;
import android.net.Uri;

public class MainActivity extends Activity {
    private WebView webView;
    private static final String HOME = "https://tahirbux57-ship-it.github.io/Digital-Khairpur/";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        createWebView();
        cookies.setAcceptThirdPartyCookies(webView, true);
        String initialUrl = callbackUrl(getIntent());
        webView.loadUrl(initialUrl == null ? HOME : initialUrl);
    }

    private WebView createWebView() {
        webView = new WebView(this);
        WebSettings s = webView.getSettings();
        s.setUserAgentString(s.getUserAgentString() + " DigitalKhairpurApp");
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(false);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                Uri uri = Uri.parse(url);
                String host = uri.getHost() == null ? "" : uri.getHost();
                if (host.equals("accounts.google.com") || host.equals("oauth2.googleapis.com")) {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                }
                return false;
            }
        });
        setContentView(webView);
        return webView;
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String url = callbackUrl(intent);
        if (url != null && webView != null) webView.loadUrl(url);
    }

    private String callbackUrl(Intent intent) {
        Uri callback = intent == null ? null : intent.getData();
        if (callback == null
                || !"pk.digitalkhairpur.app".equals(callback.getScheme())
                || !"login-callback".equals(callback.getHost())) return null;

        Uri.Builder destination = Uri.parse(HOME).buildUpon();
        String code = callback.getQueryParameter("code");
        if (code != null && !code.isEmpty()) {
            destination.appendQueryParameter("code", code);
        } else {
            String error = callback.getQueryParameter("error_description");
            if (error == null || error.isEmpty()) error = callback.getQueryParameter("error");
            if (error == null || error.isEmpty()) error = "Google sign-in could not be completed.";
            destination.appendQueryParameter("auth_error", error);
        }
        return destination.fragment("account").build().toString();
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
