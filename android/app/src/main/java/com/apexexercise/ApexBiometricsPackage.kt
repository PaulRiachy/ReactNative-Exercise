package com.apexexercise

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class ApexBiometricsPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(ApexBiometricsModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
      emptyList()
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
