"""
Analytics calculation services for Wearlo.
Computes wear-count aggregations, cost-per-wear metrics, and daily outfit streaks.
Pure Python / Django ORM, unit-tested.
"""

from datetime import date, timedelta
from typing import Any, Dict, List, Optional
from django.db.models import Count
from closet.models import ClosetItem
from outfits.models import OutfitLog


def calculate_wear_counts(user) -> List[Dict[str, Any]]:
    """
    Returns each closet item for the user with its total logged wear count,
    derived from OutfitLog + OutfitItem, sorted by wear_count descending.
    """
    items = ClosetItem.objects.filter(user=user).annotate(
        logged_wears=Count('outfit_appearances__outfit__logs', distinct=True)
    ).order_by('-logged_wears', '-created_at')

    results = []
    for item in items:
        # Combined count taking into account both logged wears and wear_count field
        total_wears = max(item.logged_wears, item.wear_count)
        results.append({
            "id": item.id,
            "category": item.category,
            "brand": item.brand,
            "color_name": item.color_name,
            "dominant_color": item.dominant_color,
            "wear_count": total_wears,
            "purchase_price": str(item.purchase_price) if item.purchase_price is not None else None,
            "original_image_url": item.original_image.url if item.original_image else None,
            "processed_image_url": item.processed_image.url if item.processed_image else None,
        })
    
    # Sort by wear count desc
    results.sort(key=lambda x: x["wear_count"], reverse=True)
    return results


def calculate_cost_per_wear(user) -> List[Dict[str, Any]]:
    """
    For items with purchase_price set, compute price / wear_count.
    Handles wear_count = 0 without dividing by zero (cost_per_wear = None).
    """
    items = ClosetItem.objects.filter(
        user=user,
        purchase_price__isnull=False
    ).annotate(
        logged_wears=Count('outfit_appearances__outfit__logs', distinct=True)
    )

    results = []
    for item in items:
        total_wears = max(item.logged_wears, item.wear_count)
        price = float(item.purchase_price) if item.purchase_price is not None else 0.0
        
        if total_wears > 0:
            cpw = round(price / total_wears, 2)
            cpw_display = f"${cpw:.2f}"
        else:
            cpw = None
            cpw_display = "Not worn yet"

        results.append({
            "id": item.id,
            "category": item.category,
            "brand": item.brand,
            "color_name": item.color_name,
            "dominant_color": item.dominant_color,
            "purchase_price": str(item.purchase_price),
            "wear_count": total_wears,
            "cost_per_wear": cpw,
            "cost_per_wear_display": cpw_display,
            "original_image_url": item.original_image.url if item.original_image else None,
            "processed_image_url": item.processed_image.url if item.processed_image else None,
        })

    # Sort by cost_per_wear ascending (best value first), placing None at the end
    results.sort(key=lambda x: (x["cost_per_wear"] is None, x["cost_per_wear"] if x["cost_per_wear"] is not None else float('inf')))
    return results


def calculate_streak(user, reference_date: Optional[date] = None) -> Dict[str, Any]:
    """
    Computes count of consecutive days with at least one OutfitLog entry.
    An active streak must end on reference_date (default today) or yesterday.
    A gap of > 1 day resets current_streak to 0.
    Calculates both current_streak and longest_streak.
    """
    if reference_date is None:
        reference_date = date.today()

    # Query distinct logged dates for the user
    logged_dates = list(
        OutfitLog.objects.filter(user=user)
        .values_list('worn_date', flat=True)
        .distinct()
        .order_by('-worn_date')
    )

    if not logged_dates:
        return {
            "current_streak": 0,
            "longest_streak": 0,
            "last_logged_date": None,
        }

    date_set = set(logged_dates)
    yesterday = reference_date - timedelta(days=1)

    # Determine anchor date for current streak
    if reference_date in date_set:
        anchor_date = reference_date
    elif yesterday in date_set:
        anchor_date = yesterday
    else:
        # Last log was prior to yesterday -> streak broken (gap > 1 day)
        anchor_date = None

    # Calculate current streak
    current_streak = 0
    if anchor_date:
        check_date = anchor_date
        while check_date in date_set:
            current_streak += 1
            check_date -= timedelta(days=1)

    # Calculate longest streak across all history
    sorted_asc_dates = sorted(date_set)
    longest_streak = 0
    temp_streak = 0
    prev_date = None

    for d in sorted_asc_dates:
        if prev_date is None or d == prev_date + timedelta(days=1):
            temp_streak += 1
        else:
            temp_streak = 1
        prev_date = d
        if temp_streak > longest_streak:
            longest_streak = temp_streak

    return {
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "last_logged_date": str(logged_dates[0]),
    }
