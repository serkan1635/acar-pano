package com.fmekran.player;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

/** Sunucu adresi ayari ve eslestirme sifirlama. */
public class SettingsActivity extends AppCompatActivity {

    private EditText serverInput;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_settings);

        SharedPreferences prefs = getSharedPreferences(MainActivity.PREFS, MODE_PRIVATE);
        serverInput = findViewById(R.id.server_url);
        serverInput.setText(prefs.getString(MainActivity.KEY_SERVER,
                getString(R.string.default_server)));

        Button save = findViewById(R.id.save_button);
        Button reset = findViewById(R.id.reset_button);
        Button back = findViewById(R.id.back_button);

        save.setOnClickListener(v -> {
            String server = normalize(serverInput.getText().toString());
            if (server.isEmpty()) {
                Toast.makeText(this, "Sunucu adresi bos", Toast.LENGTH_SHORT).show();
                return;
            }
            prefs.edit().putString(MainActivity.KEY_SERVER, server).apply();
            openPlayer(null);
        });

        reset.setOnClickListener(v -> {
            String server = normalize(serverInput.getText().toString());
            if (server.isEmpty()) {
                Toast.makeText(this, "Sunucu adresi bos", Toast.LENGTH_SHORT).show();
                return;
            }
            prefs.edit().putString(MainActivity.KEY_SERVER, server).apply();
            openPlayer("reset");
        });

        back.setOnClickListener(v -> finish());
    }

    private void openPlayer(String action) {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (action != null) {
            intent.putExtra("action", action);
        }
        startActivity(intent);
        finish();
    }

    private static String normalize(String value) {
        String server = value.trim().replaceAll("/+$", "");
        if (server.isEmpty()) {
            return "";
        }
        if (!server.matches("(?i)^https?://.*")) {
            server = "http://" + server;
        }
        return server;
    }
}
