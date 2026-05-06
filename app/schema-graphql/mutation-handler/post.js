const graphql = require('graphql');
const debug = require('debug')('graphql-sqlite3-server:schema-graphql->mutation-handler->post');

const { PostType } = require('../object-type');
const { Post } = require('../../models');

const {
  GraphQLString,
  GraphQLID,
  GraphQLNonNull,
} = graphql;

module.exports = {
  addPost: {
    type: PostType,
    args: {
      title: { type: new GraphQLNonNull(GraphQLString) },
      summary: { type: new GraphQLNonNull(GraphQLString) },
      content: { type: new GraphQLNonNull(GraphQLString) },
      photo: { type: GraphQLString },
      status: { type: GraphQLString },
      userId: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        const post = await Post.create({
          title: args.title,
          content: args.content,
          summary: args.summary,
          photo: args.photo,
          status: args.status,
          userId: args.userId,
        });
        return post;
      } catch (ex) {
        debug('Error addPost', ex);
        if (ex.name === 'SequelizeValidationError') {
          throw new Error(ex.errors[0].message);
        }
        throw new Error(ex.message);
      }
    },
  },
  updatePost: {
    type: PostType,
    args: {
      title: { type: new GraphQLNonNull(GraphQLString) },
      summary: { type: new GraphQLNonNull(GraphQLString) },
      content: { type: new GraphQLNonNull(GraphQLString) },
      photo: { type: GraphQLString },
      status: { type: GraphQLString },
      userId: { type: new GraphQLNonNull(GraphQLID) },
      id: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        await Post.update({
          title: args.title,
          content: args.content,
          summary: args.summary,
          photo: args.photo,
          status: args.status,
          userId: args.userId,
        }, {
          where: { id: args.id }
        });
        return await Post.findByPk(args.id);
      } catch (ex) {
        debug('Error updatePost', ex);
        if (ex.name === 'SequelizeValidationError') {
          throw new Error(ex.errors[0].message);
        }
        throw new Error(ex.message);
      }
    },
  },
  deletePost: {
    type: PostType,
    args: {
      id: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        const post = await Post.findByPk(args.id);
        if (post) {
          await post.destroy();
        }
        return post;
      } catch (ex) {
        debug('Error deletePost', ex);
        throw new Error(ex.message);
      }
    },
  },
};
