import { NextRequest, NextResponse } from 'next/server';
import { getMenu, addMenuItem } from '@/lib/store';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('q')?.toLowerCase();

    let menu = getMenu();
    if (category && category !== 'All') {
      menu = menu.filter((item) => item.category === category);
    }
    if (search) {
      menu = menu.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ success: true, data: menu });
  } catch (error) {
    console.error('Error fetching menu:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch menu' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, category, price, isVeg, description, isBestseller, inStock, imageUrl } = body;

    if (!name || !category || price === undefined) {
      return NextResponse.json(
        { success: false, error: 'Name, category, and price are required' },
        { status: 400 }
      );
    }

    const newItem = addMenuItem({
      name,
      category,
      price: Number(price),
      isVeg: Boolean(isVeg),
      description: description || '',
      isBestseller: Boolean(isBestseller),
      inStock: inStock !== undefined ? Boolean(inStock) : true,
      imageUrl: imageUrl || '',
    });

    return NextResponse.json({ success: true, data: newItem }, { status: 201 });
  } catch (error) {
    console.error('Error creating menu item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create menu item' },
      { status: 500 }
    );
  }
}
