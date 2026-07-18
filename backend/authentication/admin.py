from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, StudentProfile, RecruiterProfile, Resume, Skill, StudentSkill, Job, MatchResult


class CustomUserAdmin(UserAdmin):
    model = CustomUser
    list_display = ['username', 'email', 'role', 'is_staff', 'is_active']
    
    # Expose custom fields inside Admin detail panel views
    fieldsets = UserAdmin.fieldsets + (
        ('Custom Roles & Metadata', {'fields': ('role',)}),
    )
    
    # Expose custom fields inside User Creation forms
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Custom Roles & Metadata', {'fields': ('role', 'email')}),
    )


admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(StudentProfile)
admin.site.register(RecruiterProfile)
admin.site.register(Resume)
admin.site.register(Skill)
admin.site.register(StudentSkill)
admin.site.register(Job)
admin.site.register(MatchResult)
