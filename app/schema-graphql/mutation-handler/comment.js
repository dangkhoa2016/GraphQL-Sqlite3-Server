const graphql = require('graphql');
const debug = require('debug')('graphql-sqlite3-server:schema-graphql->mutation-handler->comment');

const { CommentType } = require('../object-type');
const { Comment } = require('../../models');

const {
  GraphQLString,
  GraphQLID,
  GraphQLNonNull,
} = graphql;

module.exports = {
  addComment: {
    type: CommentType,
    args: {
      postId: { type: new GraphQLNonNull(GraphQLID) },
      userId: { type: new GraphQLNonNull(GraphQLID) },
      status: { type: GraphQLString },
      comment: { type: GraphQLString },
    },
    async resolve(parent, args) {
      try {
        const comment = await Comment.create({
          comment: args.comment,
          userId: args.userId,
          postId: args.postId,
          status: args.status,
        });
        return comment;
      } catch (ex) {
        debug('Error addComment', ex);
        if (ex.name === 'SequelizeValidationError') {
          throw new Error(ex.errors[0].message);
        }
        throw new Error(ex.message);
      }
    },
  },
  updateComment: {
    type: CommentType,
    args: {
      postId: { type: new GraphQLNonNull(GraphQLID) },
      userId: { type: new GraphQLNonNull(GraphQLID) },
      status: { type: GraphQLString },
      comment: { type: GraphQLString },
      id: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        await Comment.update({
          comment: args.comment,
          userId: args.userId,
          postId: args.postId,
          status: args.status,
        }, {
          where: { id: args.id }
        });
        return await Comment.findByPk(args.id);
      } catch (ex) {
        debug('Error updateComment', ex);
        if (ex.name === 'SequelizeValidationError') {
          throw new Error(ex.errors[0].message);
        }
        throw new Error(ex.message);
      }
    },
  },
  deleteComment: {
    type: CommentType,
    args: {
      id: { type: new GraphQLNonNull(GraphQLID) },
    },
    async resolve(parent, args) {
      try {
        const comment = await Comment.findByPk(args.id);
        if (comment) {
          await comment.destroy();
        }
        return comment;
      } catch (ex) {
        debug('Error deleteComment', ex);
        throw new Error(ex.message);
      }
    },
  },
};
