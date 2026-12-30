package com.trupi365.app;

import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** The pages have room for text a little larger than usual. With more, the words would lie over each other. */
    private static final int LARGEST_TEXT = 115;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarColorPlugin.class); // Before super, so the page can use it from its first line.
        super.onCreate(savedInstanceState);
        // The phone makes our text as large as its owner chose in the settings. A change there starts this again.
        int chosen = Math.round(100 * getResources().getConfiguration().fontScale);
        getBridge().getWebView().getSettings().setTextZoom(Math.min(chosen, LARGEST_TEXT));
        EdgeToEdge.enable(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getWindow().setNavigationBarContrastEnforced(false);
    }
}
