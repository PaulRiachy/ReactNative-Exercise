package com.apexexercise

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import android.app.Activity
import android.content.Context
import android.os.Build
import android.view.WindowManager
import java.util.UUID

class ApexBiometricsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(
          ApexBiometricsModule(context),
          ApexDeviceInfoModule(context),
          ApexScreenSecurityModule(context),
      )

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
      emptyList()
}

/**
 * Blocks screenshots, screen recording, and adb-based mirroring such as Vysor or scrcpy by
 * setting FLAG_SECURE on the activity window. The last value from the CMS is saved so the next
 * cold start applies it before JavaScript runs. Protection is on until the CMS turns it off.
 */
object ScreenSecurity {
  private const val PREFERENCES = "apex-security"
  private const val KEY = "screenSecure"

  fun isEnabled(context: Context): Boolean =
      context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getBoolean(KEY, true)

  fun save(context: Context, enabled: Boolean): Boolean =
      context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
          .edit()
          .putBoolean(KEY, enabled)
          .commit()

  fun apply(activity: Activity, enabled: Boolean = isEnabled(activity)) {
    if (enabled) {
      activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    } else {
      activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }
}

class ApexScreenSecurityModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  override fun getName() = "ApexScreenSecurity"

  @ReactMethod
  fun isEnabled(promise: Promise) {
    promise.resolve(ScreenSecurity.isEnabled(reactApplicationContext))
  }

  @ReactMethod
  fun setEnabled(enabled: Boolean, promise: Promise) {
    if (!ScreenSecurity.save(reactApplicationContext, enabled)) {
      promise.reject("screen_security", "Could not save the screen security preference.")
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(enabled)
      return
    }
    activity.runOnUiThread {
      ScreenSecurity.apply(activity, enabled)
      promise.resolve(enabled)
    }
  }
}

class ApexDeviceInfoModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  override fun getName() = "ApexDeviceInfo"

  @ReactMethod
  fun getInfo(promise: Promise) {
    val preferences = reactApplicationContext.getSharedPreferences("apex-install", Context.MODE_PRIVATE)
    val installId = preferences.getString("id", null) ?: UUID.randomUUID().toString().also {
      if (!preferences.edit().putString("id", it).commit()) {
        promise.reject("install_id", "Could not save the install ID.")
        return
      }
    }
    promise.resolve(Arguments.createMap().apply {
      putString("deviceId", installId)
      putString("osVersion", Build.VERSION.RELEASE)
      putString("appVersion", reactApplicationContext.packageManager
          .getPackageInfo(reactApplicationContext.packageName, 0).versionName)
    })
  }
}

class ApexBiometricsModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
  private var promptActive = false

  override fun getName() = "ApexBiometrics"

  @ReactMethod
  fun authenticate(title: String, cancelLabel: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity as? FragmentActivity
    if (activity == null) {
      promise.resolve("unavailable")
      return
    }

    activity.runOnUiThread {
      if (promptActive || activity.isFinishing || activity.isDestroyed) {
        promise.resolve("cancelled")
        return@runOnUiThread
      }

      val status = BiometricManager.from(activity).canAuthenticate(BIOMETRIC_WEAK)
      if (status != BiometricManager.BIOMETRIC_SUCCESS &&
          status != BiometricManager.BIOMETRIC_STATUS_UNKNOWN) {
        promise.resolve("unavailable")
        return@runOnUiThread
      }

      fun finish(result: String) {
        promptActive = false
        promise.resolve(result)
      }

      try {
        val prompt = BiometricPrompt(
            activity,
            ContextCompat.getMainExecutor(activity),
            object : BiometricPrompt.AuthenticationCallback() {
              override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                finish("verified")
              }

              override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                finish(
                    when (errorCode) {
                      BiometricPrompt.ERROR_NEGATIVE_BUTTON,
                      BiometricPrompt.ERROR_USER_CANCELED,
                      BiometricPrompt.ERROR_CANCELED -> "cancelled"
                      BiometricPrompt.ERROR_NO_BIOMETRICS,
                      BiometricPrompt.ERROR_HW_NOT_PRESENT -> "unavailable"
                      else -> "failed"
                    })
              }
            })
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle(title)
            .setAllowedAuthenticators(BIOMETRIC_WEAK)
            .setNegativeButtonText(cancelLabel)
            .build()
        promptActive = true
        prompt.authenticate(info)
      } catch (error: RuntimeException) {
        finish("failed")
      }
    }
  }
}
