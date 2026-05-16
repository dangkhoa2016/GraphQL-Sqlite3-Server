const graphql = require('graphql');
const debug = require('debug')('graphql-sqlite3-server:schema-graphql->query');

const { PostType, UserType, CommentType, UserPagingType,
  PostPagingType, CommentPagingType } = require('./object-type');
const { Post, Comment, User } = require('../models');
const { PagingService } = require('../services');

const {
  GraphQLObjectType,
  GraphQLID,
  GraphQLList,
  GraphQLInt,
} = graphql;

const RootQuery = new GraphQLObjectType({
  name: 'RootQueryType',
  fields: () => ({
    getComment: {
      type: CommentType,
      args: {
        id: { type: GraphQLID },
      },
      async resolve(parent, args) {
        const comment = await Comment.findByPk(args.id);
        if (!comment) {
          throw new Error('Comment not found.');
        }
        return comment;
      },
    },
    getPost: {
      type: PostType,
      args: { id: { type: GraphQLID } },
      async resolve(parent, args) {
        const post = await Post.findByPk(args.id);
        if (!post) {
          throw new Error('Post not found.');
        }
        return post;
      },
    },
    getUser: {
      type: UserType,
      args: { id: { type: GraphQLID } },
      async resolve(parent, args) {
        const user = await User.findByPk(args.id);
        if (!user) {
          throw new Error('User not found.');
        }
        return user;
      },
    },

    comments: {
      type: new GraphQLList(CommentType),
      async resolve(parent, args) {
        return await Comment.findAll({});
      },
    },
    comments_paging_info: {
      type: CommentPagingType,
      args: {
        page_index: { type: GraphQLInt },
        page_size: { type: GraphQLInt }
      },
      async resolve(parent, args) {
        const { page_size, page_index, sort } = args;
        let sortArray = sort ? sort.split('|') : null;
        const { limit, offset } = PagingService.getPagination(page_index, page_size);
        try {
          const data = await Comment.findAndCountAll({
            where: {},
            limit, offset,
            order: sortArray ? [sortArray] : null
          });

          const comments = PagingService.getPagingData(data, page_index, limit);
          return comments;
        } catch (error) {
          debug('Error comments_paging_info', error);
          throw new Error('Error get list comments.');
        }
      },
    },

    posts: {
      type: new GraphQLList(PostType),
      args: { page_index: { type: GraphQLInt } },
      async resolve(parent, args) {
        if (args.page_index) {
          const limit = 5;
          let page_index = args.page_index || 1;
          if (page_index < 1)
            page_index = 1;
          const offset = (page_index - 1) * limit;
          return await Post.findAll({ limit, offset, where: { status: 'active' } });
        }
        
        return await Post.findAll({});
      },
    },
    posts_paging_info: {
      type: PostPagingType,
      args: {
        page_index: { type: GraphQLInt },
        page_size: { type: GraphQLInt }
      },
      async resolve(parent, args) {
        const { page_size, page_index, sort } = args;
        let sortArray = sort ? sort.split('|') : null;
        const { limit, offset } = PagingService.getPagination(page_index, page_size);
        try {
          const data = await Post.findAndCountAll({
            where: {},
            limit, offset,
            order: sortArray ? [sortArray] : null
          });

          const posts = PagingService.getPagingData(data, page_index, limit);
          return posts;
        } catch (error) {
          debug('Error posts_paging_info', error);
          throw new Error('Error get list posts.');
        }
      },
    },

    users: {
      type: new GraphQLList(UserType),
      async resolve(parent, args) {
        return await User.findAll({});
      },
    },
    users_paging_info: {
      type: UserPagingType,
      args: {
        page_index: { type: GraphQLInt },
        page_size: { type: GraphQLInt }
      },
      async resolve(parent, args) {
        const { page_size, page_index, sort } = args;
        let sortArray = sort ? sort.split('|') : null;
        const { limit, offset } = PagingService.getPagination(page_index, page_size);
        try {
          const data = await User.findAndCountAll({
            where: {},
            limit, offset,
            order: sortArray ? [sortArray] : null
          });

          const users = PagingService.getPagingData(data, page_index, limit);
          return users;
        } catch (error) {
          debug('Error users_paging_info', error);
          throw new Error('Error get list users.');
        }
      },
    },
  }),
});

module.exports = RootQuery;
