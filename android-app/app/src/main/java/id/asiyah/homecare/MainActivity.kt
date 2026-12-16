package id.asiyah.homecare

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.view.View
import android.view.ViewGroup
import android.graphics.Color
import android.content.Context
import android.content.SharedPreferences

class MainActivity : Activity() {
    private lateinit var prefs: SharedPreferences
    private lateinit var web: WebView
    private var uploadCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermission: PermissionRequest? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = getSharedPreferences("home_care_settings", Context.MODE_PRIVATE)
        val appUrl = "https://script.google.com/macros/s/AKfycbwy837SZfAdCqr2pLXKZH5MQ9QJAA3B_H-WXDddqZr7CiPKSLsvgFCA6t7AzcLiGQCMbA/exec"
        prefs.edit().putString("web_app_url", appUrl).apply()
        openApp(appUrl)
    }

    private fun showSetup() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 48, 28, 24)
            setBackgroundColor(Color.WHITE)
        }
        val title = TextView(this).apply {
            text = "Home Care Asiyah"
            textSize = 25f
            setTextColor(Color.rgb(30, 70, 110))
        }
        val info = TextView(this).apply {
            text = "Masukkan URL Web App Google Apps Script yang berakhiran /exec. Kode dan fitur Apps Script tetap dijalankan oleh server aslinya."
            textSize = 15f
            setTextColor(Color.DKGRAY)
            setPadding(0, 18, 0, 18)
        }
        val input = EditText(this).apply {
            hint = "https://script.google.com/macros/s/.../exec"
            textSize = 14f
            setSingleLine(true)
            setText(prefs.getString("web_app_url", ""))
        }
        val open = Button(this).apply {
            text = "Simpan dan Buka Aplikasi"
            setOnClickListener {
                val url = input.text.toString().trim()
                if (!url.startsWith("https://script.google.com/") || !url.endsWith("/exec")) {
                    input.error = "Gunakan URL Web App Apps Script yang berakhiran /exec"
                    return@setOnClickListener
                }
                prefs.edit().putString("web_app_url", url).apply()
                openApp(url)
            }
        }
        root.addView(title)
        root.addView(info)
        root.addView(input, LinearLayout.LayoutParams(-1, -2))
        root.addView(open)
        setContentView(root)
    }

    private fun openApp(url: String) {
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.databaseEnabled = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = true
        web.settings.javaScriptCanOpenWindowsAutomatically = true
        web.settings.setSupportMultipleWindows(false)
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val target = request.url
                return if (target.scheme == "https" || target.scheme == "http") {
                    false
                } else true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                uploadCallback?.onReceiveValue(null)
                uploadCallback = filePathCallback
                val intent = Intent(Intent.ACTION_GET_CONTENT).apply { type = "*/*" }
                startActivityForResult(Intent.createChooser(intent, "Pilih berkas"), 411)
                return true
            }

            override fun onPermissionRequest(request: PermissionRequest) {
                val wantsCamera = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) ||
                    request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (!wantsCamera) {
                    request.deny()
                    return
                }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(request.resources)
                } else {
                    pendingWebPermission = request
                    requestPermissions(arrayOf(Manifest.permission.CAMERA), 410)
                }
            }
        }
        setContentView(web)
        web.loadUrl(url)
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 411) {
            val uri = if (resultCode == RESULT_OK) data?.data else null
            uploadCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            uploadCallback = null
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 410) {
            val req = pendingWebPermission
            if (req != null && grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                req.grant(req.resources)
            } else req?.deny()
            pendingWebPermission = null
        }
    }

    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }
}
