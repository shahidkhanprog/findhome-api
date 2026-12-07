// controllers/post.controller.js

import prisma from "../lib/prisma.js";

// ==============================================================================================================================================
//                                                                        HELPERS
// ==============================================================================================================================================
const canModify = (tokenUserId, isAdmin, post) =>
  isAdmin || post.userId === tokenUserId;

const parseInteger = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : undefined;
};

const trimString = (value) =>
  typeof value === "string" ? value.trim() : undefined;
// ==============================================================================================================================================
//                                                                        no auth required
// ==============================================================================================================================================
export const getAllPosts = async (req, res) => {
  const { city, listingType, property, minPrice, maxPrice, bedroom } =
    req.query;

  try {
    const posts = await prisma.post.findMany({
      where: {
        ...(city && { city: { contains: city, mode: "insensitive" } }),
        ...(listingType && { listingType: listingType }),
        ...(property && { property: property }),
        ...(parseInteger(bedroom) !== undefined && {
          bedroom: parseInteger(bedroom),
        }),
        ...((minPrice || maxPrice) && {
          price: {
            ...(parseInteger(minPrice) !== undefined && {
              gte: parseInteger(minPrice),
            }),
            ...(parseInteger(maxPrice) !== undefined && {
              lte: parseInteger(maxPrice),
            }),
          },
        }),
      },
      include: {
        postDetails: true,
        user: {
          select: { id: true, username: true, avatar: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json(posts.filter((post) => post.user));
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                            Add Post
// ==============================================================================================================================================
export const getPost = async (req, res) => {
  const postId = req.params.id;

  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        postDetails: true,
        user: {
          select: { id: true, username: true, avatar: true },
        },
      },
    });

    if (!post || !post.user) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.status(200).json(post);
  } catch (error) {
    console.error("Error fetching post:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                 AUTHENTICATED — requires valid JWT
// ==============================================================================================================================================

export const createPost = async (req, res) => {
  const tokenUserId = req.userId;

  const {
    title,
    price,
    images,
    address,
    city,
    bedroom,
    bathroom,
    latitude,
    longitude,
    listingType,
    property,
    status,
    desc,
    utilities,
    pet,
    income,
    size,
    school,
    bus,
    restaurant,
  } = req.body;

  const titleText = trimString(title);
  const addressText = trimString(address);
  const cityText = trimString(city);
  const priceValue = parseInteger(price);
  const bedroomValue = parseInteger(bedroom);
  const bathroomValue = parseInteger(bathroom);
  const sizeValue = parseInteger(size);
  const schoolValue = parseInteger(school);
  const busValue = parseInteger(bus);
  const restaurantValue = parseInteger(restaurant);
  const latitudeText = trimString(latitude?.toString());
  const longitudeText = trimString(longitude?.toString());

  if (
    !titleText ||
    priceValue === undefined ||
    !addressText ||
    !cityText ||
    !latitudeText ||
    !longitudeText ||
    typeof listingType !== "string" ||
    !listingType.trim() ||
    typeof property !== "string" ||
    !property.trim() ||
    (images !== undefined && !Array.isArray(images))
  ) {
    return res.status(400).json({ message: "Missing required post fields" });
  }
  if (
    (bedroom !== undefined && bedroomValue === undefined) ||
    (bathroom !== undefined && bathroomValue === undefined) ||
    (size !== undefined && sizeValue === undefined) ||
    (school !== undefined && schoolValue === undefined) ||
    (bus !== undefined && busValue === undefined) ||
    (restaurant !== undefined && restaurantValue === undefined) ||
    (desc !== undefined && typeof desc !== "string") ||
    (income !== undefined && typeof income !== "string")
  ) {
    return res.status(400).json({ message: "Invalid post field" });
  }

  try {
    const post = await prisma.post.create({
      data: {
        userId: tokenUserId,
        title: titleText,
        price: priceValue,
        images: images ?? [],
        address: addressText,
        city: cityText,
        ...(bedroomValue !== undefined && { bedroom: bedroomValue }),
        ...(bathroomValue !== undefined && { bathroom: bathroomValue }),
        latitude: latitudeText,
        longitude: longitudeText,
        listingType: listingType.trim(),
        property: property.trim(),
        status: status ?? "available",

        ...(desc && {
          postDetails: {
            create: {
              desc: desc.trim(),
              utilities: utilities ?? "",
              pet: pet ?? "",
              income: income ? income.trim() : "",
              size: sizeValue ?? 0,
              school: schoolValue ?? 0,
              bus: busValue ?? 0,
              restaurant: restaurantValue ?? 0,
            },
          },
        }),
      },
      include: { postDetails: true },
    });

    res.status(201).json(post);
  } catch (error) {
    console.error("Error creating post:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                         Create Post Details
// ==============================================================================================================================================
export const createPostDetails = async (req, res) => {
  const tokenUserId = req.userId;
  const isAdmin = req.isAdmin;

  const {
    postId,
    desc,
    utilities,
    pet,
    income,
    size,
    school,
    bus,
    restaurant,
  } = req.body;

  if (!postId || !desc || !size) {
    return res
      .status(400)
      .json({ message: "Missing required postDetails fields" });
  }
  if (
    typeof desc !== "string" ||
    typeof postId !== "string" ||
    parseInteger(size) === undefined ||
    (school !== undefined && parseInteger(school) === undefined) ||
    (bus !== undefined && parseInteger(bus) === undefined) ||
    (restaurant !== undefined && parseInteger(restaurant) === undefined) ||
    (income !== undefined && typeof income !== "string")
  ) {
    return res
      .status(400)
      .json({ message: "Invalid postDetails fields" });
  }

  try {
    // Verify post exists and requester owns it (or is admin)
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    if (!canModify(tokenUserId, isAdmin, post)) {
      return res
        .status(403)
        .json({
          message: "Forbidden: You can only add details to your own posts",
        });
    }

    const details = await prisma.postDetail.create({
      data: {
        postId,
        desc: desc.trim(),
        utilities,
        pet,
        income: typeof income === "string" ? income.trim() : "",
        size: parseInteger(size),
        school: parseInteger(school) ?? 0,
        bus: parseInteger(bus) ?? 0,
        restaurant: parseInteger(restaurant) ?? 0,
      },
    });

    res.status(201).json(details);
  } catch (error) {
    console.error("Error creating post details:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                         Update Post
// ==============================================================================================================================================
export const updatePost = async (req, res) => {
  const postId = req.params.id;
  const tokenUserId = req.userId;
  const isAdmin = req.isAdmin;

  try {
    const existing = await prisma.post.findUnique({
      where: { id: postId },
      include: { postDetails: true },
    });

    if (!existing) {
      return res.status(404).json({ message: "Post not found" });
    }
    if (!canModify(tokenUserId, isAdmin, existing)) {
      return res
        .status(403)
        .json({ message: "Forbidden: You can only update your own posts" });
    }

    const {
      title,
      price,
      images,
      address,
      city,
      bedroom,
      bathroom,
      latitude,
      longitude,
      listingType,
      property,
      status,
      // postDetails fields
      desc,
      utilities,
      pet,
      income,
      size,
      school,
      bus,
      restaurant,
    } = req.body;

    const numericFields = { price, bedroom, bathroom, size, school, bus, restaurant };
    for (const [field, value] of Object.entries(numericFields)) {
      if (value !== undefined && parseInteger(value) === undefined) {
        return res
          .status(400)
          .json({ message: `Invalid numeric field: ${field}` });
      }
    }
    for (const [field, value] of Object.entries({
      title,
      address,
      city,
      desc,
      income,
      listingType,
      property,
    })) {
      if (value !== undefined && typeof value !== "string") {
        return res
          .status(400)
          .json({ message: `Invalid field: ${field}` });
      }
    }
    if (images !== undefined && !Array.isArray(images)) {
      return res
        .status(400)
        .json({ message: "Invalid field: images" });
    }
    for (const [field, value] of Object.entries({ latitude, longitude })) {
      if (
        value !== undefined &&
        (value === null ||
          (typeof value !== "string" && typeof value !== "number"))
      ) {
        return res
          .status(400)
          .json({ message: `Invalid field: ${field}` });
      }
    }

    // Build post update payload — only include fields that were sent
    const postData = {
      ...(title !== undefined && { title: title.trim() }),
      ...(price !== undefined && { price: parseInteger(price) }),
      ...(images !== undefined && { images }),
      ...(address !== undefined && { address: address.trim() }),
      ...(city !== undefined && { city: city.trim() }),
      ...(bedroom !== undefined && { bedroom: parseInteger(bedroom) }),
      ...(bathroom !== undefined && { bathroom: parseInteger(bathroom) }),
      ...(latitude !== undefined && { latitude: latitude.toString().trim() }),
      ...(longitude !== undefined && {
        longitude: longitude.toString().trim(),
      }),
      ...(listingType !== undefined && { listingType: listingType.trim() }),
      ...(property !== undefined && { property: property.trim() }),
      ...(status !== undefined && { status }),
    };

    // Build postDetails upsert payload
    const hasDetailsUpdate = [
      desc,
      utilities,
      pet,
      income,
      size,
      school,
      bus,
      restaurant,
    ].some((v) => v !== undefined);

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: {
        ...postData,
        ...(hasDetailsUpdate && {
          postDetails: {
            upsert: {
              create: {
                desc: desc ? desc.trim() : "",
                utilities: utilities ?? "",
                pet: pet ?? "",
                income: typeof income === "string" ? income.trim() : "",
                size: parseInteger(size) ?? 0,
                school: parseInteger(school) ?? 0,
                bus: parseInteger(bus) ?? 0,
                restaurant: parseInteger(restaurant) ?? 0,
              },
              update: {
                ...(desc !== undefined && { desc: desc.trim() }),
                ...(utilities !== undefined && { utilities }),
                ...(pet !== undefined && { pet }),
                ...(income !== undefined && { income: income.trim() }),
                ...(size !== undefined && { size: parseInteger(size) }),
                ...(school !== undefined && { school: parseInteger(school) }),
                ...(bus !== undefined && { bus: parseInteger(bus) }),
                ...(restaurant !== undefined && {
                  restaurant: parseInteger(restaurant),
                }),
              },
            },
          },
        }),
      },
      include: { postDetails: true },
    });

    res.status(200).json(updatedPost);
  } catch (error) {
    console.error("Error updating post:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                          Delete Post
// ==============================================================================================================================================
export const deletePost = async (req, res) => {
  const postId = req.params.id;
  const tokenUserId = req.userId;
  const isAdmin = req.isAdmin;

  try {
    const post = await prisma.post.findUnique({ where: { id: postId } });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    if (!canModify(tokenUserId, isAdmin, post)) {
      return res
        .status(403)
        .json({ message: "Forbidden: You can only delete your own posts" });
    }

    // Delete related records first (MongoDB doesn't support cascades automatically)
    await prisma.postDetail.deleteMany({ where: { postId } });
    await prisma.savePost.deleteMany({ where: { postId } });
    await prisma.post.delete({ where: { id: postId } });

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("Error deleting post:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                          Get User Posts
// ==============================================================================================================================================
export const getUserPosts = async (req, res) => {
  const targetUserId = req.params.userId;
  const tokenUserId = req.userId;
  const isAdmin = req.isAdmin;

  // Users can only view their own posts list; admins can view anyone's
  if (tokenUserId !== targetUserId && !isAdmin) {
    return res
      .status(403)
      .json({ message: "Forbidden: You can only view your own posts" });
  }

  try {
    const posts = await prisma.post.findMany({
      where: { userId: targetUserId },
      include: { postDetails: true },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json(posts);
  } catch (error) {
    console.error("Error fetching user posts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                      Only return posts that are available and whose owners are active (for public listing page)
// ==============================================================================================================================================
export const getActiveOwnerPosts = async (req, res) => {
  const { city, listingType, property, minPrice, maxPrice, bedroom } = req.query;

  try {
    const posts = await prisma.post.findMany({
      where: {
        status: "available",
        user: {
          isActive: true,
        },
        ...(city && { city: { contains: city, mode: "insensitive" } }),
        ...(listingType && { listingType }),
        ...(property && { property }),
        ...(parseInteger(bedroom) !== undefined && {
          bedroom: parseInteger(bedroom),
        }),
        ...((minPrice || maxPrice) && {
          price: {
            ...(parseInteger(minPrice) !== undefined && {
              gte: parseInteger(minPrice),
            }),
            ...(parseInteger(maxPrice) !== undefined && {
              lte: parseInteger(maxPrice),
            }),
          },
        }),
      },
      include: {
        postDetails: true,
        user: {
          select: { id: true, username: true, avatar: true, isActive: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json(posts);
  } catch (error) {
    console.error("Error fetching active owner posts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                         Get Post Stats
// ==============================================================================================================================================
export const getPostStats = async (req, res) => {
  try {
    // Use authenticated values only; never trust stats scope from the query string.
    const userFilter = req.isAdmin ? {} : { userId: req.userId };

    const [available, sold, pending, rented, publicVisible] = await Promise.all([
      prisma.post.count({ where: { status: "available", ...userFilter } }),
      prisma.post.count({ where: { status: "sold", ...userFilter } }),
      prisma.post.count({ where: { status: "pending", ...userFilter } }),
      prisma.post.count({ where: { status: "rented", ...userFilter } }),
      prisma.post.count({ where: { status: "available", user: { isActive: true }, ...userFilter } }),
    ]);

    res.status(200).json({ available, sold, pending, rented, publicVisible });
  } catch (error) {
    console.error("Error fetching post stats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// ==============================================================================================================================================
//                                                                       end
// ==============================================================================================================================================