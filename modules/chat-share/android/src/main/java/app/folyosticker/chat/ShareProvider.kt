package app.folyosticker.chat

import androidx.core.content.FileProvider

/** Kendi sınıfı olmalı; yoksa başka kitaplıkların FileProvider'ıyla çakışır. */
class ShareProvider : FileProvider()
