package com.acardoviz.display;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.Spinner;
import android.widget.Toast;

public class SettingsActivity extends Activity {

    private EditText serverUrlInput;
    private Spinner displayTypeSpinner;
    private EditText branchInput;
    private CheckBox kioskModeCheck;
    private SharedPreferences prefs;

    private static final String PREFS_NAME = "AcarDisplayPrefs";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String KEY_DISPLAY_TYPE = "display_type";
    private static final String KEY_BRANCH = "branch";
    private static final String KEY_KIOSK_MODE = "kiosk_mode";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_settings);

        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);

        serverUrlInput = findViewById(R.id.server_url);
        displayTypeSpinner = findViewById(R.id.display_type);
        branchInput = findViewById(R.id.branch_name);
        kioskModeCheck = findViewById(R.id.kiosk_mode);

        ArrayAdapter<String> adapter = new ArrayAdapter<>(this,
            android.R.layout.simple_spinner_dropdown_item,
            new String[]{"Doviz Kurlari", "Altin Piyasasi"});
        displayTypeSpinner.setAdapter(adapter);

        loadSettings();

        Button saveBtn = findViewById(R.id.save_button);
        saveBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                saveSettings();
            }
        });

        Button backBtn = findViewById(R.id.back_button);
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        });
    }

    private void loadSettings() {
        serverUrlInput.setText(prefs.getString(KEY_SERVER_URL, "http://192.168.1.100:8080"));
        branchInput.setText(prefs.getString(KEY_BRANCH, "merkez"));
        kioskModeCheck.setChecked(prefs.getBoolean(KEY_KIOSK_MODE, true));

        String type = prefs.getString(KEY_DISPLAY_TYPE, "doviz");
        displayTypeSpinner.setSelection(type.equals("altin") ? 1 : 0);
    }

    private void saveSettings() {
        String url = serverUrlInput.getText().toString().trim();
        if (url.isEmpty()) {
            Toast.makeText(this, "Sunucu adresi bos olamaz!", Toast.LENGTH_SHORT).show();
            return;
        }
        if (url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }

        String type = displayTypeSpinner.getSelectedItemPosition() == 1 ? "altin" : "doviz";
        String branch = branchInput.getText().toString().trim();
        if (branch.isEmpty()) {
            branch = "merkez";
        }

        prefs.edit()
            .putString(KEY_SERVER_URL, url)
            .putString(KEY_DISPLAY_TYPE, type)
            .putString(KEY_BRANCH, branch)
            .putBoolean(KEY_KIOSK_MODE, kioskModeCheck.isChecked())
            .apply();

        Toast.makeText(this, "Ayarlar kaydedildi! Ekran yeniden yukleniyor...",
            Toast.LENGTH_SHORT).show();
        finish();
    }
}
