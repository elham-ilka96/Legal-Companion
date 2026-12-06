from rest_framework import serializers
from .models import (
    UserProfile, LegalCase, Note,
    Document, LegalStory, Notice,
)


# ─────────────────────────────────────────────
# تابع کمکی برای نرمال‌سازی متن فارسی
# ─────────────────────────────────────────────
def _norm(s):
    """نرمال‌سازی متن فارسی برای مقایسه‌ی دقیق‌تر"""
    if not s:
        return ""
    s = str(s)
    s = s.replace("ي", "ی").replace("ك", "ک")
    s = s.replace("ۀ", "ه").replace("ة", "ه")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    s = s.replace("\u200c", " ")  # نیم‌فاصله
    s = " ".join(s.strip().split())
    return s.lower()


# ─────────────────────────────────────────────
# UserProfile
# ─────────────────────────────────────────────
class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = '__all__'


# ─────────────────────────────────────────────
# LegalCase (قدیمی)
# ─────────────────────────────────────────────
class LegalCaseSerializer(serializers.ModelSerializer):
    class Meta:
        model = LegalCase
        fields = '__all__'


# ─────────────────────────────────────────────
# Note
# ─────────────────────────────────────────────
class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        fields = ['id', 'title', 'body', 'created_at', 'updated_at']


# ─────────────────────────────────────────────
# Notice (ابلاغیه‌ها)
# ─────────────────────────────────────────────
class NoticeSerializer(serializers.ModelSerializer):
    story_id = serializers.SerializerMethodField()
    document_id = serializers.SerializerMethodField()
    debug_match = serializers.SerializerMethodField()   # موقت برای دیباگ

    class Meta:
        model = Notice
        fields = [
            "id", "document_title", "story_title", "court",
            "date", "time", "is_active",
            "hearing_date", "hearing_time",
            "story_id", "document_id", "debug_match",
        ]

    def get_story_id(self, obj):
        if not obj.story_title:
            return None
        target = _norm(obj.story_title)
        for s in LegalStory.objects.filter(user=obj.user):
            if _norm(s.title) == target:
                return str(s.id)
        return None

    def get_document_id(self, obj):
        if not obj.document_title:
            return None
        target = _norm(obj.document_title)
        for d in Document.objects.filter(user=obj.user):
            if _norm(d.original_filename) == target:
                return str(d.id)
        return None

    def get_debug_match(self, obj):
        """فقط برای دیباگ — بعداً حذف کن"""
        return {
            "notice_story_norm": _norm(obj.story_title),
            "notice_doc_norm": _norm(obj.document_title),
            "available_stories": [
                {"id": str(s.id), "title": s.title, "norm": _norm(s.title)}
                for s in LegalStory.objects.filter(user=obj.user)
            ],
            "available_docs": [
                {"id": str(d.id), "filename": d.original_filename, "norm": _norm(d.original_filename)}
                for d in Document.objects.filter(user=obj.user)
            ],
        }


# ─────────────────────────────────────────────
# LegalStory
# ─────────────────────────────────────────────
class LegalStorySerializer(serializers.ModelSerializer):
    class Meta:
        model = LegalStory
        fields = [
            'id', 'title', 'user_context', 'current_summary',
            'summary_revision', 'story_status', 'created_at',
        ]


# ─────────────────────────────────────────────
# Document
# ─────────────────────────────────────────────
class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            'id', 'original_filename', 'current_summary',
            'processing_status', 'created_at',
        ]