<?php

/**
 * Avatar Enhancements extension for phpBB.
 *
 * @copyright (c) 2026 Fernando Coz
 * @license GNU General Public License, version 2 (GPL-2.0)
 */

namespace ferdcoz\avatarenhancements\event;

use phpbb\config\config;
use phpbb\db\driver\driver_interface;
use phpbb\template\template;
use phpbb\user;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

class listener implements EventSubscriberInterface
{
    /** @var driver_interface */
    protected $db;

    /** @var config */
    protected $config;

    /** @var user */
    protected $user;

    /** @var template */
    protected $template;

    /** @var array<int, array<string, mixed>> */
    protected $avatars = array();

    /** @var array<int, array<string, mixed>> */
    protected $topic_avatars = array();

    public function __construct(driver_interface $db, config $config, user $user, template $template)
    {
        $this->db = $db;
        $this->config = $config;
        $this->user = $user;
        $this->template = $template;
    }

    public static function getSubscribedEvents()
    {
        return array(
            'core.display_forums_before' => 'load_avatars',
            'core.display_forums_modify_template_vars' => 'add_template_vars',
            'core.viewforum_modify_topics_data' => 'load_topic_avatars',
            'core.viewforum_modify_topicrow' => 'add_topic_template_vars',
            'core.page_header' => 'add_global_template_vars',
        );
    }

    public function load_avatars($event)
    {
        $this->avatars = array();

        if (!$this->should_display())
        {
            return;
        }

        $user_ids = array();
        foreach ($event['forum_rows'] as $row)
        {
            $user_id = (int) $row['forum_last_poster_id'];
            if (!empty($row['forum_last_post_time']) && $user_id > ANONYMOUS)
            {
                $user_ids[$user_id] = $user_id;
            }
        }

        if (!$user_ids)
        {
            return;
        }

        $sql = 'SELECT user_id, user_avatar, user_avatar_type, user_avatar_width, user_avatar_height
            FROM ' . USERS_TABLE . '
            WHERE ' . $this->db->sql_in_set('user_id', array_values($user_ids));
        $result = $this->db->sql_query($sql);

        while ($row = $this->db->sql_fetchrow($result))
        {
            $this->avatars[(int) $row['user_id']] = $row;
        }
        $this->db->sql_freeresult($result);
    }

    public function add_template_vars($event)
    {
        $forum_row = $event['forum_row'];
        $row = $event['row'];
        $show_avatar = $this->should_display() && !empty($row['forum_last_post_time']);
        $avatar = '';
        $user_id = (int) $row['forum_last_poster_id'];

        if ($show_avatar && isset($this->avatars[$user_id]))
        {
            $avatar = phpbb_get_user_avatar($this->avatars[$user_id], '', false, false);
        }

        $forum_row['S_LAST_POST_AVATAR'] = $show_avatar;
        $forum_row['LAST_POSTER_AVATAR'] = $avatar;
        $event['forum_row'] = $forum_row;
    }

    public function load_topic_avatars($event)
    {
        $this->topic_avatars = array();

        if (!$this->should_display())
        {
            return;
        }

        $user_ids = array();
        foreach ($event['rowset'] as $row)
        {
            $user_id = (int) $row['topic_last_poster_id'];
            if (!empty($row['topic_last_post_time']) && $user_id > ANONYMOUS)
            {
                $user_ids[$user_id] = $user_id;
            }
        }

        if (!$user_ids)
        {
            return;
        }

        $sql = 'SELECT user_id, user_avatar, user_avatar_type, user_avatar_width, user_avatar_height
            FROM ' . USERS_TABLE . '
            WHERE ' . $this->db->sql_in_set('user_id', array_values($user_ids));
        $result = $this->db->sql_query($sql);

        while ($row = $this->db->sql_fetchrow($result))
        {
            $this->topic_avatars[(int) $row['user_id']] = $row;
        }
        $this->db->sql_freeresult($result);
    }

    public function add_topic_template_vars($event)
    {
        $topic_row = $event['topic_row'];
        $row = $event['row'];
        $show_avatar = $this->should_display() && !empty($row['topic_last_post_time']);
        $avatar = '';
        $user_id = (int) $row['topic_last_poster_id'];

        if ($show_avatar && isset($this->topic_avatars[$user_id]))
        {
            $avatar = phpbb_get_user_avatar($this->topic_avatars[$user_id], '', false, false);
        }

        $topic_row['S_LAST_POST_AVATAR'] = $show_avatar;
        $topic_row['LAST_POSTER_AVATAR'] = $avatar;
        $topic_row['LAST_POST_SUBJECT_TRUNCATED'] = truncate_string(
            $topic_row['LAST_POST_SUBJECT'],
            30,
            255,
            false,
            $this->user->lang['ELLIPSIS']
        );
        $event['topic_row'] = $topic_row;
    }

    public function add_global_template_vars()
    {
        $this->template->assign_var(
            'S_AVATAR_ENHANCEMENTS',
            $this->should_display()
        );
    }

    protected function should_display()
    {
        return !empty($this->config['allow_avatar'])
            && $this->user->optionget('viewavatars')
            && isset($this->user->style['style_path'])
            && $this->user->style['style_path'] === 'modern';
    }
}
