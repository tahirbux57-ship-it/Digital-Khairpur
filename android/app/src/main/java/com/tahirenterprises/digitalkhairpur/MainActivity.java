package com.tahirenterprises.digitalkhairpur;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;

import com.getcapacitor.BridgeActivity;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.MobileAds;

public class MainActivity extends BridgeActivity {
    private AdView bannerAdView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        MobileAds.initialize(this, initializationStatus ->
                runOnUiThread(this::showTestBannerAd));
    }

    private void showTestBannerAd() {
        if (isFinishing() || bannerAdView != null) return;

        FrameLayout content = findViewById(android.R.id.content);
        if (content == null) return;

        bannerAdView = new AdView(this);
        bannerAdView.setAdUnitId("ca-app-pub-3940256099942544/6300978111");
        bannerAdView.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(
                this, getResources().getDisplayMetrics().widthPixels / getResources().getDisplayMetrics().density > 0
                        ? (int) (getResources().getDisplayMetrics().widthPixels / getResources().getDisplayMetrics().density)
                        : 320));

        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        content.addView(bannerAdView, params);
        bannerAdView.setBackgroundColor(android.graphics.Color.WHITE);
        bannerAdView.loadAd(new AdRequest.Builder().build());
    }

    @Override
    protected void onPause() {
        if (bannerAdView != null) bannerAdView.pause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (bannerAdView != null) bannerAdView.resume();
    }

    @Override
    protected void onDestroy() {
        if (bannerAdView != null) {
            bannerAdView.destroy();
            bannerAdView = null;
        }
        super.onDestroy();
    }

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
