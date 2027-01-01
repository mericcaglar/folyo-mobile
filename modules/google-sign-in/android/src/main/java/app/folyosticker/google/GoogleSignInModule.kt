package app.folyosticker.google

import android.content.Context
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoogleSignInFailed(message: String, cause: Throwable?) :
  CodedException("ERR_GOOGLE_SIGN_IN", message, cause)

/** Google'ın kendi giriş penceresi. Yalnız imzalı kimlik belgesini döner; onu sunucu doğrular. */
class GoogleSignInModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("GoogleSignIn")

    /** Kişi vazgeçerse null. */
    AsyncFunction("signInAsync") Coroutine { clientId: String, nonce: String ->
      signIn(clientId, nonce)
    }

    AsyncFunction("signOutAsync") Coroutine { ->
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    }
  }

  private suspend fun signIn(clientId: String, nonce: String): String? {
    val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
    val option = GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    try {
      val credential = CredentialManager.create(activity).getCredential(activity, request).credential
      if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        throw GoogleSignInFailed("Beklenmeyen kimlik türü: ${credential.type}", null)
      }
      return GoogleIdTokenCredential.createFrom(credential.data).idToken
    } catch (_: GetCredentialCancellationException) {
      return null
    } catch (error: CodedException) {
      throw error
    } catch (error: Exception) {
      throw GoogleSignInFailed(error.message ?: "Google kimlik vermedi", error)
    }
  }
}
